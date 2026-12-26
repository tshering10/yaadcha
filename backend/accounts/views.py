import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import (
    authenticate,
    login,
    logout,
)
from django.contrib.auth.hashers import check_password, make_password
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.db import transaction
from django.http import Http404
from django.middleware.csrf import get_token
from django.utils.encoding import force_bytes, force_str
from django.utils import timezone
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from django.views.decorators.csrf import csrf_protect
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.generics import RetrieveUpdateAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User
from .serializers import (
    EmailVerificationSerializer,
    LoginSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    RegistrationSerializer,
    UserSerializer,
)

EMAIL_VERIFICATION_CODE_TTL = timedelta(minutes=10)
MAX_EMAIL_VERIFICATION_ATTEMPTS = 5


class CsrfProtectedAPIView(APIView):
    def dispatch(self, request, *args, **kwargs):
        protected_dispatch = csrf_protect(super().dispatch)
        return protected_dispatch(request, *args, **kwargs)


def _get_user_from_uid(uid):
    try:
        user_id = force_str(urlsafe_base64_decode(uid))
        return User.objects.get(pk=user_id)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist) as exc:
        raise Http404("Invalid user identifier.") from exc


def _send_verification_code(user):
    code = f"{secrets.randbelow(1_000_000):06d}"
    user.email_verification_code_hash = make_password(code)
    user.email_verification_code_expires_at = (
        timezone.now() + EMAIL_VERIFICATION_CODE_TTL
    )
    user.email_verification_attempts = 0
    user.save(
        update_fields=(
            "email_verification_code_hash",
            "email_verification_code_expires_at",
            "email_verification_attempts",
        )
    )
    send_mail(
        subject="Verify your YaadCha email",
        message=(
            f"Your YaadCha email verification code is {code}.\n\n"
            "This code expires in 10 minutes."
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
    )


class CsrfTokenView(APIView):
    permission_classes = (AllowAny,)
    authentication_classes = ()

    def get(self, request):
        return Response({"csrfToken": get_token(request)})


class RegistrationView(CsrfProtectedAPIView):
    permission_classes = (AllowAny,)
    authentication_classes = ()
    throttle_scope = "auth_register"

    def post(self, request):
        serializer = RegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        _send_verification_code(user)
        return Response(
            {
                "detail": "Account created. Check your email for a verification code.",
            },
            status=status.HTTP_201_CREATED,
        )


class ResendVerificationView(CsrfProtectedAPIView):
    permission_classes = (AllowAny,)
    authentication_classes = ()
    throttle_scope = "auth_resend_verification"

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(email=serializer.validated_data["email"]).first()
        if user and user.is_active and not user.is_email_verified:
            _send_verification_code(user)
        return Response(
            {"detail": "If the account needs verification, an email has been sent."}
        )


class VerifyEmailView(CsrfProtectedAPIView):
    permission_classes = (AllowAny,)
    authentication_classes = ()
    throttle_scope = "auth_verify_email"

    def post(self, request):
        serializer = EmailVerificationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(
            email=serializer.validated_data["email"],
            is_active=True,
            is_email_verified=False,
        ).first()
        if (
            not user
            or not user.email_verification_code_hash
            or not user.email_verification_code_expires_at
            or user.email_verification_code_expires_at <= timezone.now()
            or user.email_verification_attempts >= MAX_EMAIL_VERIFICATION_ATTEMPTS
        ):
            raise ValidationError(
                {"detail": "The verification code is invalid or expired."}
            )

        if not check_password(
            serializer.validated_data["code"], user.email_verification_code_hash
        ):
            user.email_verification_attempts += 1
            user.save(update_fields=("email_verification_attempts",))
            raise ValidationError(
                {"detail": "The verification code is invalid or expired."}
            )

        user.is_email_verified = True
        user.email_verification_code_hash = ""
        user.email_verification_code_expires_at = None
        user.email_verification_attempts = 0
        user.save(
            update_fields=(
                "is_email_verified",
                "email_verification_code_hash",
                "email_verification_code_expires_at",
                "email_verification_attempts",
            )
        )
        login(request, user, backend=settings.AUTHENTICATION_BACKENDS[0])
        return Response(UserSerializer(user).data)


class LoginView(CsrfProtectedAPIView):
    permission_classes = (AllowAny,)
    authentication_classes = ()
    throttle_scope = "auth_login"

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        credentials = serializer.validated_data
        user = authenticate(
            request,
            email=credentials["email"],
            password=credentials["password"],
        )
        if user and not user.is_email_verified:
            raise ValidationError(
                {"detail": "Verify your email address before logging in."}
            )
        if user is None:
            candidate = User.objects.filter(email=credentials["email"]).first()
            if (
                candidate
                and candidate.check_password(credentials["password"])
                and candidate.is_active
                and not candidate.is_email_verified
            ):
                raise ValidationError(
                    {"detail": "Verify your email address before logging in."}
                )
            raise ValidationError({"detail": "Invalid email or password."})
        login(request, user)
        return Response(UserSerializer(user).data)


class LogoutView(CsrfProtectedAPIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class PasswordResetRequestView(CsrfProtectedAPIView):
    permission_classes = (AllowAny,)
    authentication_classes = ()
    throttle_scope = "auth_password_reset"

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(
            email=serializer.validated_data["email"],
            is_active=True,
            is_email_verified=True,
        ).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            reset_url = (
                f"{settings.FRONTEND_URL.rstrip('/')}/reset-password"
                f"?uid={uid}&token={token}"
            )
            send_mail(
                subject="Reset your YaadCha password",
                message=(
                    "Use this link to choose a new password. "
                    f"If you did not request this, ignore this email:\n\n{reset_url}"
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
            )
        return Response(
            {"detail": "If an account exists for that email, a reset link has been sent."}
        )


class PasswordResetConfirmView(CsrfProtectedAPIView):
    permission_classes = (AllowAny,)
    authentication_classes = ()
    throttle_scope = "auth_password_reset_confirm"

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = _get_user_from_uid(serializer.validated_data["uid"])
        token = serializer.validated_data["token"]
        if (
            not user.is_active
            or not user.is_email_verified
            or not default_token_generator.check_token(user, token)
        ):
            raise ValidationError({"token": "This password reset link is invalid or expired."})
        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=("password",))
        return Response({"detail": "Password has been reset."})


class CurrentUserView(RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = (IsAuthenticated,)

    def get_object(self):
        return self.request.user

    def delete(self, request, *args, **kwargs):
        with transaction.atomic():
            request.user.delete()
            logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)

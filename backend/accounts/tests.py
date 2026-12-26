import re
from datetime import timedelta
from urllib.parse import parse_qs, urlparse

from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from django.core.cache import cache
from django.core import mail
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from reminders.models import DocumentType, UserDocument


class AccountApiTests(APITestCase):
    password = "S0mething-secure-with-symbols!"

    def setUp(self):
        super().setUp()
        cache.clear()

    def _verification_code_from_email(self):
        match = re.search(r"\b(\d{6})\b", mail.outbox[-1].body)
        self.assertIsNotNone(match)
        return match.group(1)

    def _create_verified_user(self, email="user@example.com"):
        user = get_user_model().objects.create_user(
            email=email,
            name="Test User",
            password=self.password,
            is_email_verified=True,
        )
        return user

    def _verification_token_from_email(self):
        link = mail.outbox[-1].body.splitlines()[-1]
        query = parse_qs(urlparse(link).query)
        return query["uid"][0], query["token"][0]

    def test_registration_requires_verification_before_login(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "name": "New User",
                "email": " NEW@Example.com ",
                "password": self.password,
            },
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = get_user_model().objects.get(email="new@example.com")
        self.assertFalse(user.is_email_verified)
        self.assertEqual(user.phone, "")
        self.assertEqual(len(mail.outbox), 1)

        response = self.client.post(
            "/api/auth/login/",
            {"email": user.email, "password": self.password},
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        code = self._verification_code_from_email()
        self.assertNotEqual(user.email_verification_code_hash, code)
        response = self.client.post(
            "/api/auth/verify-email/",
            {"email": user.email, "code": code},
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("sessionid", self.client.cookies)
        user.refresh_from_db()
        self.assertTrue(user.is_email_verified)

        response = self.client.get("/api/users/me/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["id"], user.id)

        response = self.client.post("/api/auth/logout/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        response = self.client.get("/api/users/me/")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_invalid_verification_code_does_not_verify_account(self):
        user = get_user_model().objects.create_user(
            email="unverified@example.com", name="Unverified", password=self.password
        )

        response = self.client.post(
            "/api/auth/verify-email/",
            {"email": user.email, "code": "000000"},
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        user.refresh_from_db()
        self.assertFalse(user.is_email_verified)

    def test_verification_code_has_a_five_attempt_limit(self):
        user = get_user_model().objects.create_user(
            email="attempts@example.com", name="Attempts", password=self.password
        )
        user.email_verification_code_hash = make_password("123456")
        user.email_verification_code_expires_at = timezone.now() + timedelta(minutes=10)
        user.email_verification_attempts = 4
        user.save(
            update_fields=(
                "email_verification_code_hash",
                "email_verification_code_expires_at",
                "email_verification_attempts",
            )
        )

        response = self.client.post(
            "/api/auth/verify-email/",
            {"email": user.email, "code": "654321"},
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        user.refresh_from_db()
        self.assertEqual(user.email_verification_attempts, 5)

        response = self.client.post(
            "/api/auth/verify-email/",
            {"email": user.email, "code": "123456"},
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        user.refresh_from_db()
        self.assertFalse(user.is_email_verified)

    def test_expired_verification_code_is_rejected(self):
        user = get_user_model().objects.create_user(
            email="expired@example.com", name="Expired", password=self.password
        )
        user.email_verification_code_hash = make_password("123456")
        user.email_verification_code_expires_at = timezone.now() - timedelta(minutes=1)
        user.save(
            update_fields=(
                "email_verification_code_hash",
                "email_verification_code_expires_at",
            )
        )

        response = self.client.post(
            "/api/auth/verify-email/",
            {"email": user.email, "code": "123456"},
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        user.refresh_from_db()
        self.assertFalse(user.is_email_verified)

    def test_registration_validates_and_normalizes_optional_nepal_phone(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "name": "Phone User",
                "email": "phone@example.com",
                "password": self.password,
                "phone": "98-1234-5678",
            },
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = get_user_model().objects.get(email="phone@example.com")
        self.assertEqual(user.phone, "+9779812345678")

        response = self.client.post(
            "/api/auth/register/",
            {
                "name": "Invalid Phone",
                "email": "invalid-phone@example.com",
                "password": self.password,
                "phone": "+1 415 555 0123",
            },
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(
            get_user_model().objects.filter(email="invalid-phone@example.com").exists()
        )

    def test_password_reset_is_generic_and_changes_password(self):
        user = self._create_verified_user()

        response = self.client.post(
            "/api/auth/password-reset/", {"email": user.email}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mail.outbox), 1)
        query = parse_qs(urlparse(mail.outbox[0].body.splitlines()[-1]).query)

        response = self.client.post(
            "/api/auth/password-reset/",
            {"email": "unknown@example.com"},
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mail.outbox), 1)

        response = self.client.post(
            "/api/auth/password-reset-confirm/",
            {
                "uid": query["uid"][0],
                "token": query["token"][0],
                "new_password": "An0ther-secure-password!",
            },
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        user.refresh_from_db()
        self.assertTrue(user.check_password("An0ther-secure-password!"))
        self.assertFalse(user.check_password(self.password))

    def test_login_requires_csrf_token(self):
        user = self._create_verified_user()
        csrf_client = APIClient(enforce_csrf_checks=True)

        response = csrf_client.post(
            "/api/auth/login/",
            {"email": user.email, "password": self.password},
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        response = csrf_client.get("/api/auth/csrf/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        response = csrf_client.post(
            "/api/auth/login/",
            {"email": user.email, "password": self.password},
            HTTP_X_CSRFTOKEN=response.data["csrfToken"],
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_login_accepts_csrf_request_from_frontend_origin(self):
        user = self._create_verified_user()
        csrf_client = APIClient(enforce_csrf_checks=True)
        response = csrf_client.get("/api/auth/csrf/", HTTP_HOST="localhost")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        response = csrf_client.post(
            "/api/auth/login/",
            {"email": user.email, "password": self.password},
            HTTP_HOST="localhost",
            HTTP_ORIGIN="http://localhost:3000",
            HTTP_X_CSRFTOKEN=response.data["csrfToken"],
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_login_is_rate_limited(self):
        user = self._create_verified_user()
        for _ in range(5):
            response = self.client.post(
                "/api/auth/login/",
                {"email": user.email, "password": "incorrect-password"},
            )
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        response = self.client.post(
            "/api/auth/login/",
            {"email": user.email, "password": "incorrect-password"},
        )
        self.assertEqual(response.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

    def test_account_deletion_removes_owned_documents(self):
        user = self._create_verified_user()
        document = UserDocument.objects.create(
            user=user,
            document_type=DocumentType.objects.create(name="Passport"),
            expiry_date="2030-01-01",
        )
        self.client.force_authenticate(user)

        response = self.client.delete("/api/users/me/")

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(get_user_model().objects.filter(pk=user.pk).exists())
        self.assertFalse(UserDocument.objects.filter(pk=document.pk).exists())

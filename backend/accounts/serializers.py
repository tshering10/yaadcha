from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import User
from .validators import normalize_nepal_mobile_phone


class UserSerializer(serializers.ModelSerializer):
    phone = serializers.CharField(required=False, allow_blank=True, max_length=30)

    class Meta:
        model = User
        fields = ("id", "name", "email", "phone", "district", "consent")
        read_only_fields = ("id", "email")

    def validate_phone(self, value):
        return _validate_nepal_phone(value)


class RegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, style={"input_type": "password"})
    phone = serializers.CharField(required=False, allow_blank=True, max_length=30)

    class Meta:
        model = User
        fields = ("name", "email", "password", "phone", "district", "consent")

    def validate_email(self, value):
        normalized_email = User.objects.normalize_email(value).lower()
        if User.objects.filter(email=normalized_email).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return normalized_email

    def validate_phone(self, value):
        return _validate_nepal_phone(value)

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        password = validated_data.pop("password")
        return User.objects.create_user(
            password=password,
            is_email_verified=False,
            **validated_data,
        )


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(
        write_only=True, trim_whitespace=False, style={"input_type": "password"}
    )

    def validate_email(self, value):
        return User.objects.normalize_email(value).lower()


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        return User.objects.normalize_email(value).lower()


class EmailVerificationSerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.RegexField(regex=r"^\d{6}$")

    def validate_email(self, value):
        return User.objects.normalize_email(value).lower()


class PasswordResetConfirmSerializer(serializers.Serializer):
    new_password = serializers.CharField(
        write_only=True, trim_whitespace=False, style={"input_type": "password"}
    )
    uid = serializers.CharField()
    token = serializers.CharField()

    def validate_new_password(self, value):
        validate_password(value, user=self.context.get("user"))
        return value


def _validate_nepal_phone(value):
    if not value:
        return value
    try:
        return normalize_nepal_mobile_phone(value)
    except ValueError as exc:
        raise serializers.ValidationError(str(exc)) from exc

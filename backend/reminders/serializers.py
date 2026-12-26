from rest_framework import serializers

from .dates import ad_to_bikram_sambat, bikram_sambat_to_ad
from .models import (
    DocumentType,
    ReminderLog,
    ReminderRule,
    UserDocument,
)


class DocumentTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = DocumentType
        fields = (
            "id",
            "name",
            "requirements",
            "renewal_office",
            "source",
            "last_checked",
            "is_active",
        )
        read_only_fields = ("id",)


class ReminderRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReminderRule
        fields = ("id", "document_type", "days_before", "message", "is_active")
        read_only_fields = ("id",)


class UserDocumentSerializer(serializers.ModelSerializer):
    expiry_date = serializers.DateField(required=False)
    expiry_date_bs = serializers.CharField(
        required=False, allow_blank=False, write_only=True
    )
    expiry_date_bs_display = serializers.SerializerMethodField()

    class Meta:
        model = UserDocument
        fields = (
            "id",
            "user",
            "document_type",
            "expiry_date",
            "expiry_date_bs",
            "expiry_date_bs_display",
            "last_renewed_at",
            "nickname",
            "channel",
        )
        read_only_fields = ("id", "user", "last_renewed_at")

    def validate(self, attrs):
        ad_date = attrs.get("expiry_date")
        bs_date = attrs.pop("expiry_date_bs", None)
        if ad_date is not None and bs_date is not None:
            raise serializers.ValidationError(
                "Provide either expiry_date (AD) or expiry_date_bs, not both."
            )
        if bs_date is not None:
            try:
                attrs["expiry_date"] = bikram_sambat_to_ad(bs_date)
            except ValueError as exc:
                raise serializers.ValidationError(
                    {"expiry_date_bs": str(exc)}
                ) from exc
        elif ad_date is None and (
            self.instance is None or not self.partial
        ):
            raise serializers.ValidationError(
                "Provide an expiry_date (AD) or expiry_date_bs."
            )
        return attrs

    def get_expiry_date_bs_display(self, obj):
        return ad_to_bikram_sambat(obj.expiry_date)

    def validate_channel(self, value):
        if value in (UserDocument.Channel.SMS, UserDocument.Channel.BOTH):
            user = self.context["request"].user
            if not user.consent:
                raise serializers.ValidationError(
                    "Enable SMS consent in your profile before selecting SMS reminders."
                )
        return value


class MarkRenewedSerializer(serializers.Serializer):
    expiry_date = serializers.DateField(required=False)
    expiry_date_bs = serializers.CharField(
        required=False, allow_blank=False, write_only=True
    )

    def validate(self, attrs):
        ad_date = attrs.get("expiry_date")
        bs_date = attrs.pop("expiry_date_bs", None)
        if ad_date is not None and bs_date is not None:
            raise serializers.ValidationError(
                "Provide either expiry_date (AD) or expiry_date_bs, not both."
            )
        if bs_date is not None:
            try:
                attrs["expiry_date"] = bikram_sambat_to_ad(bs_date)
            except ValueError as exc:
                raise serializers.ValidationError(
                    {"expiry_date_bs": str(exc)}
                ) from exc
        elif ad_date is None:
            raise serializers.ValidationError(
                "Provide an expiry_date (AD) or expiry_date_bs."
            )
        value = attrs["expiry_date"]
        document = self.context["document"]
        if value <= document.expiry_date:
            raise serializers.ValidationError(
                {
                    "expiry_date": (
                        "The new expiry date must be later than the current "
                        "expiry date."
                    )
                }
            )
        attrs["expiry_date"] = value
        return attrs


class ReminderLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReminderLog
        fields = (
            "id",
            "document",
            "rule",
            "channel",
            "expiry_date",
            "status",
            "attempts",
            "sent_at",
        )
        read_only_fields = fields

from rest_framework import serializers

from .models import DocumentType, ReminderLog, ReminderRule, UserDocument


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
    class Meta:
        model = UserDocument
        fields = (
            "id",
            "user",
            "document_type",
            "expiry_date",
            "last_renewed_at",
            "nickname",
            "channel",
        )
        read_only_fields = ("id", "user", "last_renewed_at")

    def validate_channel(self, value):
        if value in (UserDocument.Channel.SMS, UserDocument.Channel.BOTH):
            user = self.context["request"].user
            if not user.consent:
                raise serializers.ValidationError(
                    "Enable SMS consent in your profile before selecting SMS reminders."
                )
        return value


class MarkRenewedSerializer(serializers.Serializer):
    expiry_date = serializers.DateField()

    def validate_expiry_date(self, value):
        document = self.context["document"]
        if value <= document.expiry_date:
            raise serializers.ValidationError(
                "The new expiry date must be later than the current expiry date."
            )
        return value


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
            "sent_at",
        )
        read_only_fields = fields

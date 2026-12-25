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
        fields = ("id", "user", "document_type", "expiry_date", "nickname", "channel")
        read_only_fields = ("id", "user")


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

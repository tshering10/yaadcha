from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


class DocumentType(models.Model):
    name = models.CharField(max_length=150, unique=True)
    requirements = models.TextField(blank=True)
    renewal_office = models.CharField(max_length=200, blank=True)
    source = models.URLField(blank=True)
    last_checked = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("name",)

    def __str__(self):
        return self.name


class ReminderRule(models.Model):
    document_type = models.ForeignKey(
        DocumentType, on_delete=models.CASCADE, related_name="reminder_rules"
    )
    days_before = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    message = models.TextField()
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("document_type", "days_before")
        constraints = [
            models.UniqueConstraint(
                fields=("document_type", "days_before"),
                name="unique_rule_per_document_type_and_day",
            )
        ]

    def __str__(self):
        return f"{self.document_type}: {self.days_before} days before"


class UserDocument(models.Model):
    class Channel(models.TextChoices):
        EMAIL = "email", "Email"
        SMS = "sms", "SMS"
        BOTH = "both", "Email and SMS"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="documents",
    )
    document_type = models.ForeignKey(
        DocumentType, on_delete=models.PROTECT, related_name="user_documents"
    )
    expiry_date = models.DateField()
    last_renewed_at = models.DateTimeField(null=True, blank=True)
    nickname = models.CharField(max_length=100, blank=True)
    channel = models.CharField(
        max_length=10, choices=Channel.choices, default=Channel.EMAIL
    )

    class Meta:
        ordering = ("expiry_date",)

    def __str__(self):
        return self.nickname or f"{self.document_type} - {self.expiry_date}"


class ReminderLog(models.Model):
    class Channel(models.TextChoices):
        EMAIL = "email", "Email"
        SMS = "sms", "SMS"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        SENT = "sent", "Sent"
        FAILED = "failed", "Failed"

    document = models.ForeignKey(
        UserDocument, on_delete=models.CASCADE, related_name="reminder_logs"
    )
    rule = models.ForeignKey(
        ReminderRule, on_delete=models.PROTECT, related_name="reminder_logs"
    )
    channel = models.CharField(max_length=10, choices=Channel.choices)
    expiry_date = models.DateField()
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.PENDING
    )
    sent_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-expiry_date",)
        constraints = [
            models.UniqueConstraint(
                fields=("document", "rule", "channel", "expiry_date"),
                name="unique_reminder_log_per_document_rule_channel_expiry",
            )
        ]

    def __str__(self):
        return f"{self.document} - {self.channel} - {self.status}"

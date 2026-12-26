from django.conf import settings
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
    days_before = models.IntegerField()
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
        SIMULATED = "simulated", "Simulated"
        FAILED = "failed", "Failed"
        SKIPPED = "skipped", "Skipped"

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
    attempts = models.PositiveSmallIntegerField(default=0)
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


class ReminderJobRun(models.Model):
    class Status(models.TextChoices):
        RUNNING = "running", "Running"
        COMPLETED = "completed", "Completed"
        FAILED = "failed", "Failed"

    started_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.RUNNING
    )
    emails_sent = models.PositiveIntegerField(default=0)
    sms_simulated = models.PositiveIntegerField(default=0)
    failure_count = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("-started_at",)
        verbose_name = "reminder job run"
        verbose_name_plural = "reminder job runs"

    def __str__(self):
        return f"Reminder run at {self.started_at:%Y-%m-%d %H:%M:%S}"

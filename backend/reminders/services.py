import logging
import smtplib
from datetime import timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import F
from django.utils import timezone

from .models import ReminderLog, UserDocument

logger = logging.getLogger(__name__)
MAX_EMAIL_ATTEMPTS = 3


def _channels_for_document(document):
    channels = []
    if document.channel in (UserDocument.Channel.EMAIL, UserDocument.Channel.BOTH):
        channels.append(ReminderLog.Channel.EMAIL)
    if (
        document.user.consent
        and document.channel in (UserDocument.Channel.SMS, UserDocument.Channel.BOTH)
    ):
        channels.append(ReminderLog.Channel.SMS)
    return channels


def _email_content(reminder_log):
    document = reminder_log.document
    document_label = document.nickname or document.document_type.name
    subject = f"YaadCha renewal reminder: {document.document_type.name}"
    message = (
        f"{reminder_log.rule.message}\n\n"
        f"Document: {document_label}\n"
        f"Expiry date: {reminder_log.expiry_date.isoformat()}"
    )
    return subject, message


def _deliver_reminder(reminder_log):
    if reminder_log.channel == ReminderLog.Channel.SMS:
        logger.info(
            "SMS reminder simulated for document %s and reminder log %s.",
            reminder_log.document_id,
            reminder_log.pk,
        )
        reminder_log.status = ReminderLog.Status.SIMULATED
        reminder_log.save(update_fields=("status",))
        return "simulated"

    reminder_log.attempts += 1
    subject, message = _email_content(reminder_log)
    try:
        sent_count = send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[reminder_log.document.user.email],
            fail_silently=False,
        )
    except (OSError, smtplib.SMTPException):
        logger.exception("Email delivery failed for reminder log %s.", reminder_log.pk)
        reminder_log.status = ReminderLog.Status.FAILED
        reminder_log.save(update_fields=("status", "attempts"))
        return "failed"

    if sent_count != 1:
        logger.error(
            "Email backend did not confirm delivery for reminder log %s.",
            reminder_log.pk,
        )
        reminder_log.status = ReminderLog.Status.FAILED
        reminder_log.save(update_fields=("status", "attempts"))
        return "failed"

    reminder_log.status = ReminderLog.Status.SENT
    reminder_log.sent_at = timezone.now()
    reminder_log.save(update_fields=("status", "attempts", "sent_at"))
    return "sent"


def _get_due_rules(document, today):
    remaining_days = (document.expiry_date - today).days
    return [
        rule
        for rule in document.document_type.reminder_rules.all()
        if rule.is_active and rule.days_before >= remaining_days
    ]


def _create_due_logs(document, due_rules, selected_rule, counts):
    for rule in due_rules:
        for channel in _channels_for_document(document):
            is_selected_rule = rule.pk == selected_rule.pk
            default_status = (
                ReminderLog.Status.PENDING
                if is_selected_rule
                else ReminderLog.Status.SKIPPED
            )
            reminder_log, created = ReminderLog.objects.get_or_create(
                document=document,
                rule=rule,
                channel=channel,
                expiry_date=document.expiry_date,
                defaults={"status": default_status},
            )
            counts["created"] += int(created)
            if not is_selected_rule and reminder_log.status in (
                ReminderLog.Status.PENDING,
                ReminderLog.Status.FAILED,
            ):
                reminder_log.status = ReminderLog.Status.SKIPPED
                reminder_log.save(update_fields=("status",))
                counts["skipped"] += 1
            elif created and default_status == ReminderLog.Status.SKIPPED:
                counts["skipped"] += 1


def process_due_reminders(run_date=None):
    today = run_date or timezone.localdate()
    counts = {
        "created": 0,
        "sent": 0,
        "simulated": 0,
        "failed": 0,
        "skipped": 0,
    }

    documents = (
        UserDocument.objects.filter(
            user__is_active=True,
            user__is_email_verified=True,
            document_type__is_active=True,
        )
        .select_related("user", "document_type")
        .prefetch_related("document_type__reminder_rules")
    )

    for document in documents:
        due_rules = _get_due_rules(document, today)
        if not due_rules:
            continue
        most_urgent_rule = min(due_rules, key=lambda rule: rule.days_before)
        _create_due_logs(document, due_rules, most_urgent_rule, counts)

    pending_log_ids = ReminderLog.objects.filter(
        status__in=(ReminderLog.Status.PENDING, ReminderLog.Status.FAILED),
        attempts__lt=MAX_EMAIL_ATTEMPTS,
        expiry_date=F("document__expiry_date"),
        document__user__is_active=True,
        document__user__is_email_verified=True,
        document__document_type__is_active=True,
        rule__is_active=True,
        rule__document_type=F("document__document_type"),
    ).values_list("pk", flat=True)

    for reminder_log_id in pending_log_ids:
        with transaction.atomic():
            try:
                reminder_log = (
                    ReminderLog.objects.select_for_update()
                    .select_related("document__user", "document__document_type", "rule")
                    .get(pk=reminder_log_id)
                )
            except ReminderLog.DoesNotExist:
                continue

            if reminder_log.status not in (
                ReminderLog.Status.PENDING,
                ReminderLog.Status.FAILED,
            ):
                continue
            if reminder_log.attempts >= MAX_EMAIL_ATTEMPTS:
                continue
            if reminder_log.channel not in _channels_for_document(
                reminder_log.document
            ):
                continue

            outcome = _deliver_reminder(reminder_log)
            counts[outcome] += 1

    return counts

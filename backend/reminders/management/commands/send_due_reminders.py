import logging
import smtplib

from django.conf import settings
from django.core.mail import send_mail
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from reminders.models import ReminderJobRun
from reminders.services import process_due_reminders

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = "Send or simulate reminders due today in the configured local timezone."

    def _send_operations_alert(self, job_run, message):
        recipient = settings.OPERATIONS_ALERT_EMAIL
        if not recipient:
            logger.error(
                "Reminder job run %s needs attention, but "
                "OPERATIONS_ALERT_EMAIL is not configured.",
                job_run.pk,
            )
            self.stderr.write(
                self.style.ERROR(
                    "Set OPERATIONS_ALERT_EMAIL to receive reminder-job alerts."
                )
            )
            return False

        try:
            sent_count = send_mail(
                subject=f"YaadCha reminder job needs attention (run {job_run.pk})",
                message=message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[recipient],
                fail_silently=False,
            )
        except (OSError, smtplib.SMTPException):
            logger.exception(
                "Could not email the operations alert for job run %s.",
                job_run.pk,
            )
            return False

        if sent_count != 1:
            logger.error(
                "Email backend did not confirm the operations alert for job run %s.",
                job_run.pk,
            )
            return False
        return True

    def handle(self, *args, **options):
        job_run = ReminderJobRun.objects.create()
        counts = None
        completed = False
        try:
            counts = process_due_reminders()
            completed = True
        finally:
            job_run.finished_at = timezone.now()
            job_run.status = (
                ReminderJobRun.Status.COMPLETED
                if completed
                else ReminderJobRun.Status.FAILED
            )
            job_run.emails_sent = counts["sent"] if counts else 0
            job_run.sms_simulated = counts["simulated"] if counts else 0
            job_run.failure_count = (
                counts["failed"] if counts else 1
            )
            job_run.save(
                update_fields=(
                    "finished_at",
                    "status",
                    "emails_sent",
                    "sms_simulated",
                    "failure_count",
                )
            )
            if not completed:
                self._send_operations_alert(
                    job_run,
                    "The scheduled reminder command stopped unexpectedly. "
                    f"Run ID: {job_run.pk}. Check backend logs for details.",
                )

        if counts["failed"]:
            self._send_operations_alert(
                job_run,
                "The scheduled reminder command completed with email delivery "
                f"failures.\n\nRun ID: {job_run.pk}\n"
                f"Failed deliveries: {counts['failed']}\n"
                f"Successful email sends: {counts['sent']}\n"
                f"Simulated SMS reminders: {counts['simulated']}",
            )
            self.stderr.write(
                self.style.ERROR(
                    f"Run {job_run.pk} completed with "
                    f"{counts['failed']} failed email delivery attempt(s)."
                )
            )
            raise CommandError("Reminder run had failed email deliveries.")

        self.stdout.write(
            self.style.SUCCESS(
                "Reminder run complete: "
                f"{counts['created']} created, "
                f"{counts['sent']} sent, "
                f"{counts['simulated']} SMS simulated, "
                f"{counts['failed']} failures, "
                f"{counts['skipped']} older rules skipped."
            )
        )

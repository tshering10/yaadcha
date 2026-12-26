from django.core.management.base import BaseCommand
from django.utils import timezone

from reminders.models import ReminderJobRun
from reminders.services import process_due_reminders


class Command(BaseCommand):
    help = "Send or simulate reminders due today in the configured local timezone."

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

        style = self.style.WARNING if counts["failed"] else self.style.SUCCESS
        self.stdout.write(
            style(
                "Reminder run complete: "
                f"{counts['created']} created, "
                f"{counts['sent']} sent, "
                f"{counts['simulated']} SMS simulated, "
                f"{counts['failed']} failures, "
                f"{counts['skipped']} older rules skipped."
            )
        )

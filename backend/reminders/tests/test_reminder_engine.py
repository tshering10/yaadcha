import smtplib
from datetime import date, timedelta
from io import StringIO
from unittest.mock import patch

from django.contrib import admin
from django.contrib.auth import get_user_model
from django.core import mail
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings

from reminders.models import (
    DocumentType,
    ReminderJobRun,
    ReminderLog,
    ReminderRule,
    UserDocument,
)
from reminders.services import process_due_reminders


class ReminderEngineTests(TestCase):
    run_date = date(2030, 1, 1)

    def setUp(self):
        user = get_user_model().objects.create_user(
            email="verified@example.com",
            name="Test User",
            password="secure-test-password",
            is_email_verified=True,
        )
        self.document_type = DocumentType.objects.create(name="Passport")
        self.rule = ReminderRule.objects.create(
            document_type=self.document_type,
            days_before=30,
            message="Your document is due for renewal.",
        )
        self.document = UserDocument.objects.create(
            user=user,
            document_type=self.document_type,
            expiry_date=self.run_date + timedelta(days=30),
            nickname="Travel passport",
        )

    def test_due_email_is_sent_once_when_command_runs_twice(self):
        output = StringIO()
        with patch("reminders.services.timezone.localdate", return_value=self.run_date):
            call_command("send_due_reminders", stdout=output)
            call_command("send_due_reminders", stdout=output)

        self.assertEqual(len(mail.outbox), 1)
        log = ReminderLog.objects.get()
        self.assertEqual(log.status, ReminderLog.Status.SENT)
        self.assertIsNotNone(log.sent_at)
        self.assertIn("Travel passport", mail.outbox[0].body)
        self.assertIn("2030-01-31", mail.outbox[0].body)
        self.assertEqual(ReminderLog.objects.count(), 1)

    def test_renewed_expiry_starts_a_new_reminder_cycle(self):
        first_run = process_due_reminders(self.run_date)
        self.assertEqual(first_run["sent"], 1)

        self.document.expiry_date += timedelta(days=20)
        self.document.save(update_fields=("expiry_date",))
        second_run = process_due_reminders(self.run_date + timedelta(days=20))

        self.assertEqual(second_run["sent"], 1)
        self.assertEqual(len(mail.outbox), 2)
        self.assertEqual(
            ReminderLog.objects.filter(
                document=self.document, status=ReminderLog.Status.SENT
            ).count(),
            2,
        )

    def test_reminder_waits_until_due_then_catches_up(self):
        counts_before = process_due_reminders(self.run_date - timedelta(days=1))
        counts_after = process_due_reminders(self.run_date + timedelta(days=1))

        self.assertEqual(counts_before["sent"], 0)
        self.assertEqual(counts_after["sent"], 1)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(ReminderLog.objects.get().status, ReminderLog.Status.SENT)

    def test_catch_up_sends_only_the_most_recent_due_rule(self):
        self.rule.message = "Thirty-day reminder."
        self.rule.save(update_fields=("message",))
        urgent_rule = ReminderRule.objects.create(
            document_type=self.document_type,
            days_before=14,
            message="Fourteen-day reminder.",
        )
        catch_up_date = self.run_date + timedelta(days=20)

        counts = process_due_reminders(catch_up_date)

        self.assertEqual(counts["sent"], 1)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("Fourteen-day reminder.", mail.outbox[0].body)
        logs = {
            log.rule.days_before: log.status
            for log in ReminderLog.objects.filter(document=self.document)
        }
        self.assertEqual(logs[14], ReminderLog.Status.SENT)
        self.assertEqual(logs[30], ReminderLog.Status.SKIPPED)
        self.assertEqual(urgent_rule.days_before, 14)

    def test_expiry_day_and_overdue_rules_are_supported(self):
        ReminderRule.objects.create(
            document_type=self.document_type,
            days_before=0,
            message="Expiry-day reminder.",
        )
        overdue_rule = ReminderRule.objects.create(
            document_type=self.document_type,
            days_before=-5,
            message="Five-days-overdue reminder.",
        )

        counts = process_due_reminders(self.document.expiry_date + timedelta(days=5))

        self.assertEqual(counts["sent"], 1)
        self.assertIn("Five-days-overdue reminder.", mail.outbox[0].body)
        self.assertEqual(
            ReminderLog.objects.get(rule=overdue_rule).status,
            ReminderLog.Status.SENT,
        )

    def test_sms_is_logged_as_simulated_without_sending(self):
        self.document.channel = UserDocument.Channel.SMS
        self.document.user.consent = True
        self.document.user.save(update_fields=("consent",))
        self.document.save(update_fields=("channel",))

        counts = process_due_reminders(self.run_date)

        self.assertEqual(counts["simulated"], 1)
        self.assertEqual(len(mail.outbox), 0)
        log = ReminderLog.objects.get(channel=ReminderLog.Channel.SMS)
        self.assertEqual(log.status, ReminderLog.Status.SIMULATED)
        self.assertIsNone(log.sent_at)

    def test_sms_without_consent_is_not_scheduled(self):
        self.document.channel = UserDocument.Channel.SMS
        self.document.save(update_fields=("channel",))

        counts = process_due_reminders(self.run_date)

        self.assertEqual(counts["created"], 0)
        self.assertEqual(ReminderLog.objects.count(), 0)

    def test_both_channels_send_email_and_simulate_sms(self):
        self.document.channel = UserDocument.Channel.BOTH
        self.document.user.consent = True
        self.document.user.save(update_fields=("consent",))
        self.document.save(update_fields=("channel",))

        counts = process_due_reminders(self.run_date)

        self.assertEqual(counts["sent"], 1)
        self.assertEqual(counts["simulated"], 1)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(ReminderLog.objects.count(), 2)

    def test_failed_email_is_retried_on_a_later_day_before_expiry(self):
        with patch(
            "reminders.services.send_mail",
            side_effect=[smtplib.SMTPException("mail unavailable"), 1],
        ) as send_mail:
            first_run = process_due_reminders(self.run_date)
            log = ReminderLog.objects.get()
            self.assertEqual(log.status, ReminderLog.Status.FAILED)
            self.assertIsNone(log.sent_at)

            second_run = process_due_reminders(self.run_date + timedelta(days=1))

        log.refresh_from_db()
        self.assertEqual(first_run["failed"], 1)
        self.assertEqual(second_run["sent"], 1)
        self.assertEqual(log.status, ReminderLog.Status.SENT)
        self.assertIsNotNone(log.sent_at)
        self.assertEqual(send_mail.call_count, 2)

    def test_email_retry_stops_after_three_attempts(self):
        failure = smtplib.SMTPException("mail unavailable")
        with patch("reminders.services.send_mail", side_effect=failure) as send_mail:
            for day in range(3):
                process_due_reminders(self.run_date + timedelta(days=day))

            final_run = process_due_reminders(self.run_date + timedelta(days=3))

        log = ReminderLog.objects.get()
        self.assertEqual(send_mail.call_count, 3)
        self.assertEqual(log.attempts, 3)
        self.assertEqual(log.status, ReminderLog.Status.FAILED)
        self.assertEqual(final_run["failed"], 0)

    def test_admin_job_run_records_last_run_and_failure_count(self):
        output = StringIO()
        with override_settings(OPERATIONS_ALERT_EMAIL="ops@example.com"):
            with (
                patch(
                    "reminders.services.timezone.localdate",
                    return_value=self.run_date,
                ),
                patch(
                    "reminders.services.send_mail",
                    side_effect=smtplib.SMTPException("mail unavailable"),
                ),
                patch(
                    "reminders.management.commands.send_due_reminders.send_mail",
                    return_value=1,
                ) as send_alert,
                self.assertRaises(CommandError),
            ):
                call_command("send_due_reminders", stdout=output)

        job_run = ReminderJobRun.objects.latest("started_at")
        self.assertIn(ReminderJobRun, admin.site._registry)
        self.assertEqual(job_run.status, ReminderJobRun.Status.COMPLETED)
        self.assertIsNotNone(job_run.finished_at)
        self.assertEqual(job_run.failure_count, 1)
        send_alert.assert_called_once()
        self.assertEqual(send_alert.call_args.kwargs["recipient_list"], ["ops@example.com"])

    def test_unexpected_command_failure_is_alerted_and_remains_visible(self):
        with (
            override_settings(OPERATIONS_ALERT_EMAIL="ops@example.com"),
            patch(
                "reminders.management.commands.send_due_reminders.process_due_reminders",
                side_effect=RuntimeError("database operation failed"),
            ),
            patch(
                "reminders.management.commands.send_due_reminders.send_mail",
                return_value=1,
            ) as send_alert,
            self.assertRaisesRegex(RuntimeError, "database operation failed"),
        ):
            call_command("send_due_reminders")

        job_run = ReminderJobRun.objects.latest("started_at")
        self.assertEqual(job_run.status, ReminderJobRun.Status.FAILED)
        self.assertEqual(job_run.failure_count, 1)
        send_alert.assert_called_once()

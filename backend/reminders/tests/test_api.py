from datetime import date, timedelta

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from reminders.models import DocumentType, ReminderLog, ReminderRule, UserDocument


class ReminderApiTests(APITestCase):
    def setUp(self):
        user_model = get_user_model()
        self.user = user_model.objects.create_user(
            email="user@example.com", name="Regular User", password="test-password"
        )
        self.other_user = user_model.objects.create_user(
            email="other@example.com", name="Other User", password="test-password"
        )
        self.admin = user_model.objects.create_superuser(
            email="admin@example.com", name="Admin", password="test-password"
        )
        self.document_type = DocumentType.objects.create(name="Passport")
        self.rule = ReminderRule.objects.create(
            document_type=self.document_type,
            days_before=30,
            message="Renew your document soon.",
        )
        self.user_document = UserDocument.objects.create(
            user=self.user,
            document_type=self.document_type,
            expiry_date=date(2030, 1, 1),
        )
        self.other_document = UserDocument.objects.create(
            user=self.other_user,
            document_type=self.document_type,
            expiry_date=date(2030, 2, 1),
        )
        self.user_log = ReminderLog.objects.create(
            document=self.user_document,
            rule=self.rule,
            channel=ReminderLog.Channel.EMAIL,
            expiry_date=self.user_document.expiry_date,
        )
        self.other_log = ReminderLog.objects.create(
            document=self.other_document,
            rule=self.rule,
            channel=ReminderLog.Channel.EMAIL,
            expiry_date=self.other_document.expiry_date,
        )

    def test_user_can_only_list_and_retrieve_their_documents(self):
        self.client.force_authenticate(self.user)

        response = self.client.get("/api/documents/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [item["id"] for item in response.data["results"]],
            [self.user_document.id],
        )
        response = self.client.get(f"/api/documents/{self.other_document.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_document_filters_are_validated_and_owner_scoped(self):
        self.client.force_authenticate(self.user)
        other_document = UserDocument.objects.create(
            user=self.user,
            document_type=DocumentType.objects.create(name="Driver licence"),
            expiry_date=date(2020, 1, 1),
        )

        response = self.client.get(
            "/api/documents/",
            {
                "document_type": self.document_type.id,
                "channel": UserDocument.Channel.EMAIL,
                "expiry_status": "upcoming",
            },
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(
            [item["id"] for item in response.data["results"]],
            [self.user_document.id],
        )
        self.assertNotIn(other_document.id, [item["id"] for item in response.data["results"]])

        response = self.client.get("/api/documents/?channel=carrier-pigeon")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_document_lists_are_paginated_with_capped_page_size(self):
        self.client.force_authenticate(self.user)
        for day in range(105):
            UserDocument.objects.create(
                user=self.user,
                document_type=self.document_type,
                expiry_date=date(2030, 1, 1) + timedelta(days=day),
            )

        response = self.client.get("/api/documents/?page_size=1000")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 106)
        self.assertEqual(len(response.data["results"]), 100)
        self.assertIsNotNone(response.data["next"])

    def test_user_document_creation_uses_authenticated_user(self):
        self.client.force_authenticate(self.user)

        response = self.client.post(
            "/api/documents/",
            {
                "user": self.other_user.id,
                "document_type": self.document_type.id,
                "expiry_date": "2031-01-01",
                "nickname": "Travel passport",
                "channel": UserDocument.Channel.EMAIL,
            },
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        created_document = UserDocument.objects.get(id=response.data["id"])
        self.assertEqual(created_document.user, self.user)

    def test_users_can_update_and_delete_only_their_documents(self):
        self.client.force_authenticate(self.user)

        response = self.client.patch(
            f"/api/documents/{self.user_document.id}/",
            {"nickname": "Updated passport"},
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user_document.refresh_from_db()
        self.assertEqual(self.user_document.nickname, "Updated passport")

        response = self.client.delete(f"/api/documents/{self.other_document.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(UserDocument.objects.filter(pk=self.other_document.pk).exists())

        response = self.client.delete(f"/api/documents/{self.user_document.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(UserDocument.objects.filter(pk=self.user_document.pk).exists())

    def test_mark_renewed_updates_expiry_and_timestamp(self):
        self.client.force_authenticate(self.user)

        response = self.client.post(
            f"/api/documents/{self.user_document.id}/mark_renewed/",
            {"expiry_date": "2031-01-01"},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user_document.refresh_from_db()
        self.assertEqual(self.user_document.expiry_date, date(2031, 1, 1))
        self.assertIsNotNone(self.user_document.last_renewed_at)

    def test_mark_renewed_accepts_bikram_sambat_expiry_date(self):
        self.client.force_authenticate(self.user)

        response = self.client.post(
            f"/api/documents/{self.user_document.id}/mark_renewed/",
            {"expiry_date_bs": "2087-09-17"},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["expiry_date"], "2031-01-01")
        self.assertEqual(response.data["expiry_date_bs_display"], "2087-09-17")

    def test_mark_renewed_requires_a_later_expiry_date(self):
        self.client.force_authenticate(self.user)

        response = self.client.post(
            f"/api/documents/{self.user_document.id}/mark_renewed/",
            {"expiry_date": "2030-01-01"},
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.user_document.refresh_from_db()
        self.assertIsNone(self.user_document.last_renewed_at)

    def test_document_can_be_created_with_bikram_sambat_expiry_date(self):
        self.client.force_authenticate(self.user)

        response = self.client.post(
            "/api/documents/",
            {
                "document_type": self.document_type.id,
                "expiry_date_bs": "2077-05-19",
                "channel": UserDocument.Channel.EMAIL,
            },
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["expiry_date"], "2020-09-04")
        self.assertEqual(response.data["expiry_date_bs_display"], "2077-05-19")

    def test_document_rejects_invalid_bikram_sambat_expiry_date(self):
        self.client.force_authenticate(self.user)

        response = self.client.post(
            "/api/documents/",
            {
                "document_type": self.document_type.id,
                "expiry_date_bs": "2077-13-32",
            },
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_sms_channel_requires_user_consent(self):
        self.client.force_authenticate(self.user)

        response = self.client.patch(
            f"/api/documents/{self.user_document.id}/",
            {"channel": UserDocument.Channel.SMS},
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        response = self.client.patch(
            "/api/users/me/", {"consent": True}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        response = self.client.patch(
            f"/api/documents/{self.user_document.id}/",
            {"channel": UserDocument.Channel.SMS},
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_current_user_endpoint_only_updates_safe_profile_fields(self):
        response = self.client.get("/api/users/me/")
        self.assertIn(
            response.status_code,
            (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN),
        )

        self.client.force_authenticate(self.user)
        response = self.client.patch(
            "/api/users/me/",
            {"email": self.other_user.email, "name": "Updated Name"},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.email, "user@example.com")
        self.assertEqual(self.user.name, "Updated Name")
        self.assertNotIn("password", response.data)

    def test_user_can_only_read_their_reminder_logs(self):
        self.client.force_authenticate(self.user)

        response = self.client.get("/api/reminder-logs/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [item["id"] for item in response.data["results"]],
            [self.user_log.id],
        )

    def test_reminder_logs_can_be_filtered_by_status_and_expiry(self):
        self.user_log.status = ReminderLog.Status.SENT
        self.user_log.save(update_fields=("status",))
        self.client.force_authenticate(self.user)

        response = self.client.get(
            "/api/reminder-logs/?channel=email&status=sent&expiry_status=upcoming"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["id"], self.user_log.id)

        response = self.client.get("/api/reminder-logs/?status=not-a-status")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_reminder_logs_are_read_only(self):
        self.client.force_authenticate(self.user)

        response = self.client.post("/api/reminder-logs/", {})

        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)

    def test_document_types_are_publicly_readable_and_admin_writable(self):
        response = self.client.get("/api/document-types/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.client.force_authenticate(self.user)
        response = self.client.post("/api/document-types/", {"name": "Driving licence"})
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(self.admin)
        response = self.client.post(
            "/api/document-types/", {"name": "Driving licence"}
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_reminder_rules_are_admin_only(self):
        self.client.force_authenticate(self.user)
        response = self.client.get("/api/reminder-rules/")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(self.admin)
        response = self.client.get("/api/reminder-rules/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_admin_can_create_expiry_day_and_overdue_rules(self):
        self.client.force_authenticate(self.admin)

        for days_before in (0, -5):
            response = self.client.post(
                "/api/reminder-rules/",
                {
                    "document_type": self.document_type.id,
                    "days_before": days_before,
                    "message": "Reminder",
                },
            )
            self.assertEqual(response.status_code, status.HTTP_201_CREATED)

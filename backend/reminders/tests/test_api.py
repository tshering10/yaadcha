from datetime import date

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
        self.assertEqual([item["id"] for item in response.data], [self.user_document.id])
        response = self.client.get(f"/api/documents/{self.other_document.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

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
        self.assertEqual([item["id"] for item in response.data], [self.user_log.id])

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

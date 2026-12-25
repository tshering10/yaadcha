from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from accounts.views import CurrentUserView
from reminders.views import (
    DocumentTypeViewSet,
    ReminderLogViewSet,
    ReminderRuleViewSet,
    UserDocumentViewSet,
)

router = DefaultRouter()
router.register("document-types", DocumentTypeViewSet, basename="document-type")
router.register("reminder-rules", ReminderRuleViewSet, basename="reminder-rule")
router.register("documents", UserDocumentViewSet, basename="user-document")
router.register("reminder-logs", ReminderLogViewSet, basename="reminder-log")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/users/me/", CurrentUserView.as_view(), name="current-user"),
    path("api/", include(router.urls)),
]

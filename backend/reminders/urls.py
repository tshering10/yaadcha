from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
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
    path("api/", include(router.urls)),
]

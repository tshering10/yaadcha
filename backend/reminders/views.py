from django.utils import timezone
from rest_framework.decorators import action
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet, ReadOnlyModelViewSet

from .models import DocumentType, ReminderLog, ReminderRule, UserDocument
from .permissions import IsAdminOrReadOnly
from .serializers import (
    DocumentTypeSerializer,
    MarkRenewedSerializer,
    ReminderLogSerializer,
    ReminderRuleSerializer,
    UserDocumentSerializer,
)


class DocumentTypeViewSet(ModelViewSet):
    serializer_class = DocumentTypeSerializer
    permission_classes = (IsAdminOrReadOnly,)

    def get_queryset(self):
        queryset = DocumentType.objects.all()
        if not self.request.user.is_staff:
            queryset = queryset.filter(is_active=True)
        return queryset


class ReminderRuleViewSet(ModelViewSet):
    queryset = ReminderRule.objects.select_related("document_type")
    serializer_class = ReminderRuleSerializer
    permission_classes = (IsAdminUser,)


class UserDocumentViewSet(ModelViewSet):
    serializer_class = UserDocumentSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        return UserDocument.objects.filter(user=self.request.user).select_related(
            "document_type"
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=("post",))
    def mark_renewed(self, request, pk=None):
        document = self.get_object()
        serializer = MarkRenewedSerializer(
            data=request.data, context={"document": document}
        )
        serializer.is_valid(raise_exception=True)
        document.expiry_date = serializer.validated_data["expiry_date"]
        document.last_renewed_at = timezone.now()
        document.save(update_fields=("expiry_date", "last_renewed_at"))
        return Response(self.get_serializer(document).data)


class ReminderLogViewSet(ReadOnlyModelViewSet):
    serializer_class = ReminderLogSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        queryset = ReminderLog.objects.select_related(
            "document", "document__user", "rule"
        )
        if self.request.user.is_staff:
            return queryset
        return queryset.filter(document__user=self.request.user)

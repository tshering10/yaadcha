from django.utils import timezone
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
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


def _filter_expiry_status(queryset, value):
    if value is None:
        return queryset
    lookups = {
        "upcoming": "gt",
        "today": "exact",
        "overdue": "lt",
    }
    if value not in lookups:
        raise ValidationError(
            {"expiry_status": "Choose upcoming, today, or overdue."}
        )
    return queryset.filter(
        **{f"expiry_date__{lookups[value]}": timezone.localdate()}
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
        queryset = UserDocument.objects.filter(
            user=self.request.user
        ).select_related("document_type")
        document_type = self.request.query_params.get("document_type")
        if document_type:
            try:
                document_type_id = int(document_type)
                if document_type_id < 1:
                    raise ValueError
            except ValueError as exc:
                raise ValidationError(
                    {"document_type": "Provide a valid document type ID."}
                ) from exc
            queryset = queryset.filter(document_type_id=document_type_id)

        channel = self.request.query_params.get("channel")
        valid_channels = {choice.value for choice in UserDocument.Channel}
        if channel:
            if channel not in valid_channels:
                raise ValidationError({"channel": "Provide a valid channel."})
            queryset = queryset.filter(channel=channel)

        return _filter_expiry_status(
            queryset, self.request.query_params.get("expiry_status")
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
        if not self.request.user.is_staff:
            queryset = queryset.filter(document__user=self.request.user)

        channel = self.request.query_params.get("channel")
        valid_channels = {choice.value for choice in ReminderLog.Channel}
        if channel:
            if channel not in valid_channels:
                raise ValidationError({"channel": "Provide a valid channel."})
            queryset = queryset.filter(channel=channel)

        status_value = self.request.query_params.get("status")
        valid_statuses = {choice.value for choice in ReminderLog.Status}
        if status_value:
            if status_value not in valid_statuses:
                raise ValidationError({"status": "Provide a valid reminder status."})
            queryset = queryset.filter(status=status_value)

        document = self.request.query_params.get("document")
        if document:
            try:
                document_id = int(document)
                if document_id < 1:
                    raise ValueError
            except ValueError as exc:
                raise ValidationError(
                    {"document": "Provide a valid document ID."}
                ) from exc
            queryset = queryset.filter(document_id=document_id)

        return _filter_expiry_status(
            queryset, self.request.query_params.get("expiry_status")
        )

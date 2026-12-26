from django.contrib import admin

from .models import (
    DocumentType,
    ReminderJobRun,
    ReminderLog,
    ReminderRule,
    UserDocument,
)


@admin.register(DocumentType)
class DocumentTypeAdmin(admin.ModelAdmin):
    list_display = ("name", "renewal_office", "last_checked", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name", "renewal_office")


@admin.register(ReminderRule)
class ReminderRuleAdmin(admin.ModelAdmin):
    list_display = ("document_type", "days_before", "is_active")
    list_filter = ("document_type", "is_active")


@admin.register(UserDocument)
class UserDocumentAdmin(admin.ModelAdmin):
    list_display = ("document_type", "user", "expiry_date", "nickname", "channel")
    list_filter = ("document_type", "channel")
    search_fields = ("user__email", "nickname")


@admin.register(ReminderLog)
class ReminderLogAdmin(admin.ModelAdmin):
    list_display = (
        "document",
        "rule",
        "channel",
        "expiry_date",
        "status",
        "attempts",
        "sent_at",
    )
    list_filter = ("channel", "status", "expiry_date")
    search_fields = ("document__user__email", "document__nickname")


@admin.register(ReminderJobRun)
class ReminderJobRunAdmin(admin.ModelAdmin):
    list_display = (
        "started_at",
        "finished_at",
        "status",
        "emails_sent",
        "sms_simulated",
        "failure_count",
    )
    ordering = ("-started_at",)
    list_per_page = 10
    readonly_fields = (
        "started_at",
        "finished_at",
        "status",
        "emails_sent",
        "sms_simulated",
        "failure_count",
    )

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

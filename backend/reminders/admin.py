from django.contrib import admin

from .models import DocumentType, ReminderLog, ReminderRule, UserDocument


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
    list_display = ("document", "rule", "channel", "expiry_date", "status", "sent_at")
    list_filter = ("channel", "status", "expiry_date")
    search_fields = ("document__user__email", "document__nickname")

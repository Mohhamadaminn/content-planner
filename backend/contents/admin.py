from django.contrib import admin

from .models import Content, ContentStatusHistory, MediaLink


class MediaLinkInline(admin.TabularInline):
    model = MediaLink
    extra = 0


class ContentStatusHistoryInline(admin.TabularInline):
    model = ContentStatusHistory
    extra = 0
    can_delete = False
    readonly_fields = ("from_status", "to_status", "changed_by", "changed_at", "note")

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Content)
class ContentAdmin(admin.ModelAdmin):
    list_display = ("title", "user", "status", "content_type", "deleted_at")
    list_select_related = ("user",)
    list_filter = ("status", "content_type")
    search_fields = ("title", "user__email")
    raw_id_fields = ("user", "idea", "content_pillar")
    # The board fields are managed by the move service, which keeps positions
    # and the history consistent.
    readonly_fields = (
        "status",
        "position",
        "published_at",
        "deleted_at",
        "created_at",
        "updated_at",
    )
    inlines = [MediaLinkInline, ContentStatusHistoryInline]

    def has_add_permission(self, request):
        return False

from django.contrib import admin

from .models import ContentPillar, Idea


@admin.register(ContentPillar)
class ContentPillarAdmin(admin.ModelAdmin):
    list_display = ("title", "user", "order", "deleted_at")
    list_select_related = ("user",)
    search_fields = ("title", "user__email")
    raw_id_fields = ("user",)
    readonly_fields = ("deleted_at", "created_at", "updated_at")


@admin.register(Idea)
class IdeaAdmin(admin.ModelAdmin):
    list_display = ("title", "user", "status", "priority", "deleted_at")
    list_select_related = ("user",)
    list_filter = ("status", "priority", "content_type")
    search_fields = ("title", "user__email")
    raw_id_fields = ("user", "content_pillar")
    readonly_fields = ("deleted_at", "created_at", "updated_at")

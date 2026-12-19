from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q

from common.choices import ContentType
from common.models import SoftDeleteModel, TimeStampedModel


class Content(TimeStampedModel, SoftDeleteModel):
    class Status(models.TextChoices):
        PLANNING = "Planning", "Planning"
        SCRIPTING = "Scripting", "Scripting"
        PRODUCTION = "Production", "Production"
        EDITING = "Editing", "Editing"
        READY = "Ready", "Ready"
        PUBLISHED = "Published", "Published"

    # Cards in these columns are ordered manually. Published is sorted by
    # published_at instead, because that column only grows.
    POSITIONED_STATUSES = (
        Status.PLANNING,
        Status.SCRIPTING,
        Status.PRODUCTION,
        Status.EDITING,
        Status.READY,
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="contents"
    )
    idea = models.ForeignKey(
        "ideas.Idea",
        on_delete=models.SET_NULL,
        related_name="contents",
        null=True,
        blank=True,
    )
    content_pillar = models.ForeignKey(
        "ideas.ContentPillar", on_delete=models.RESTRICT, related_name="contents"
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, max_length=5000)
    content_type = models.CharField(max_length=20, choices=ContentType.choices)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PLANNING)
    position = models.PositiveIntegerField(default=0)
    script = models.TextField(blank=True, max_length=20000)
    caption = models.TextField(blank=True, max_length=2200)
    hashtags = models.TextField(blank=True, max_length=2200)
    publish_at = models.DateTimeField(null=True, blank=True)
    published_at = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True, max_length=5000)

    class Meta:
        ordering = ["-created_at", "-id"]
        indexes = [
            models.Index(fields=["user", "status", "position"], name="content_board_idx"),
            models.Index(fields=["user", "publish_at"], name="content_user_publish_idx"),
        ]
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(status="Published", published_at__isnull=False)
                    | (~Q(status="Published") & Q(published_at__isnull=True))
                ),
                name="content_published_at_matches_status",
            ),
        ]

    def __str__(self):
        return self.title

    def clean(self):
        super().clean()
        errors = {}
        if self.content_pillar_id and self.content_pillar.user_id != self.user_id:
            errors["content_pillar"] = "This pillar belongs to another user."
        if self.idea_id and self.idea.user_id != self.user_id:
            errors["idea"] = "This idea belongs to another user."
        if errors:
            raise ValidationError(errors)


class ContentStatusHistory(models.Model):
    content = models.ForeignKey(Content, on_delete=models.CASCADE, related_name="status_history")
    from_status = models.CharField(
        max_length=20, choices=Content.Status.choices, null=True, blank=True
    )
    to_status = models.CharField(max_length=20, choices=Content.Status.choices)
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="status_changes",
        null=True,
        blank=True,
    )
    changed_at = models.DateTimeField(auto_now_add=True)
    note = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ["-changed_at", "-id"]
        verbose_name_plural = "content status history"


class MediaLink(models.Model):
    class MediaType(models.TextChoices):
        IMAGE = "image", "Image"
        VIDEO = "video", "Video"
        DOCUMENT = "document", "Document"
        OTHER = "other", "Other"

    content = models.ForeignKey(Content, on_delete=models.CASCADE, related_name="media")
    name = models.CharField(max_length=100, blank=True)
    url = models.URLField(max_length=2000)
    media_type = models.CharField(
        max_length=20, choices=MediaType.choices, default=MediaType.OTHER
    )
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.name or self.url

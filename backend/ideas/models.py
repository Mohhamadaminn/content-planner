from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import RegexValidator
from django.db import models

from common.choices import ContentType
from common.models import SoftDeleteModel, TimeStampedModel

hex_color_validator = RegexValidator(
    regex=r"^#[0-9A-Fa-f]{6}\Z", message="Enter a color like #8B5E3C."
)


class ContentPillar(TimeStampedModel, SoftDeleteModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="pillars"
    )
    title = models.CharField(max_length=100)
    description = models.TextField(blank=True, max_length=2000)
    color = models.CharField(max_length=7, blank=True, validators=[hex_color_validator])
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.title


class Idea(TimeStampedModel, SoftDeleteModel):
    class Priority(models.IntegerChoices):
        LOW = 1, "Low"
        MEDIUM = 2, "Medium"
        HIGH = 3, "High"

    class Status(models.TextChoices):
        RAW = "Raw", "Raw"
        UNDER_REVIEW = "UnderReview", "Under review"
        APPROVED = "Approved", "Approved"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="ideas"
    )
    # RESTRICT: a pillar in use cannot be hard deleted, but deleting the whole
    # user still cascades to both.
    content_pillar = models.ForeignKey(
        ContentPillar,
        on_delete=models.RESTRICT,
        related_name="ideas",
        null=True,
        blank=True,
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, max_length=5000)
    content_type = models.CharField(max_length=20, choices=ContentType.choices, blank=True)
    source = models.CharField(max_length=255, blank=True)
    priority = models.PositiveSmallIntegerField(
        choices=Priority.choices, default=Priority.MEDIUM
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.RAW)
    notes = models.TextField(blank=True, max_length=5000)

    class Meta:
        ordering = ["-created_at", "-id"]
        indexes = [models.Index(fields=["user", "status"], name="idea_user_status_idx")]

    def __str__(self):
        return self.title

    def clean(self):
        super().clean()
        if self.content_pillar_id and self.content_pillar.user_id != self.user_id:
            raise ValidationError({"content_pillar": "This pillar belongs to another user."})

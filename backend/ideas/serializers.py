from django.db.models import Q
from rest_framework import serializers

from common.serializers import PartialSaveMixin

from .models import ContentPillar, Idea


class ContentPillarSerializer(PartialSaveMixin, serializers.ModelSerializer):
    class Meta:
        model = ContentPillar
        fields = ("id", "title", "description", "color", "order", "created_at", "updated_at")


class ReorderPillarsSerializer(serializers.Serializer):
    ids = serializers.ListField(child=serializers.IntegerField(min_value=1), allow_empty=True)

    def validate_ids(self, value):
        if len(value) != len(set(value)):
            raise serializers.ValidationError("Each active pillar must appear exactly once.")
        return value


class PillarSummarySerializer(serializers.ModelSerializer):
    """Lets the client show a pillar even after it was deleted."""

    is_deleted = serializers.BooleanField(read_only=True)

    class Meta:
        model = ContentPillar
        fields = ("id", "title", "color", "is_deleted")


class SelectablePillarField(serializers.PrimaryKeyRelatedField):
    """The user's own active pillars, plus the one the object already has."""

    def get_queryset(self):
        selectable = Q(deleted_at__isnull=True)
        instance = self.parent.instance
        if instance is not None and instance.content_pillar_id:
            selectable |= Q(pk=instance.content_pillar_id)
        return ContentPillar.objects.filter(selectable, user=self.context["request"].user)


class IdeaSerializer(PartialSaveMixin, serializers.ModelSerializer):
    content_pillar = SelectablePillarField(required=False, allow_null=True)
    content_pillar_detail = PillarSummarySerializer(source="content_pillar", read_only=True)

    class Meta:
        model = Idea
        fields = (
            "id",
            "content_pillar",
            "content_pillar_detail",
            "title",
            "description",
            "content_type",
            "source",
            "priority",
            "status",
            "notes",
            "created_at",
            "updated_at",
        )

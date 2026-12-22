from urllib.parse import urlsplit

from rest_framework import serializers

from common.choices import ContentType
from common.serializers import PartialSaveMixin
from ideas.serializers import PillarSummarySerializer, SelectablePillarField

from .models import Content, ContentStatusHistory, MediaLink


class ContentSerializer(PartialSaveMixin, serializers.ModelSerializer):
    content_pillar = SelectablePillarField()
    content_pillar_detail = PillarSummarySerializer(source="content_pillar", read_only=True)
    idea = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = Content
        fields = (
            "id",
            "idea",
            "content_pillar",
            "content_pillar_detail",
            "title",
            "description",
            "content_type",
            "status",
            "position",
            "script",
            "caption",
            "hashtags",
            "publish_at",
            "published_at",
            "notes",
            "created_at",
            "updated_at",
        )
        # The status and the position change only through the move endpoint.
        read_only_fields = ("status", "position")

    def validate(self, attrs):
        if "published_at" in attrs:
            is_published = (
                self.instance is not None and self.instance.status == Content.Status.PUBLISHED
            )
            if not is_published:
                raise serializers.ValidationError(
                    {"published_at": "Only a published content has a published time."}
                )
            if attrs["published_at"] is None:
                raise serializers.ValidationError(
                    {"published_at": "A published content needs a published time."}
                )
        return attrs


class ContentCardSerializer(serializers.ModelSerializer):
    content_pillar_detail = PillarSummarySerializer(source="content_pillar", read_only=True)

    class Meta:
        model = Content
        fields = (
            "id",
            "title",
            "content_type",
            "status",
            "position",
            "content_pillar",
            "content_pillar_detail",
            "publish_at",
            "published_at",
        )
        read_only_fields = fields


class CalendarItemSerializer(ContentCardSerializer):
    calendar_at = serializers.DateTimeField(read_only=True)

    class Meta(ContentCardSerializer.Meta):
        fields = (*ContentCardSerializer.Meta.fields, "calendar_at")
        read_only_fields = fields


class BoardCardSerializer(ContentCardSerializer):
    media_count = serializers.IntegerField(read_only=True)

    class Meta(ContentCardSerializer.Meta):
        fields = (*ContentCardSerializer.Meta.fields, "media_count")
        read_only_fields = fields


class MoveSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Content.Status.choices)
    position = serializers.IntegerField(min_value=0, required=False)
    note = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")


class ContentStatusHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ContentStatusHistory
        fields = ("id", "from_status", "to_status", "changed_by", "changed_at", "note")
        read_only_fields = fields


class MediaLinkSerializer(PartialSaveMixin, serializers.ModelSerializer):
    class Meta:
        model = MediaLink
        fields = ("id", "name", "url", "media_type", "order", "created_at")
        read_only_fields = ("created_at",)

    def validate_url(self, value):
        # Only web links: javascript:, data: and similar would be dangerous
        # when the frontend renders them.
        if urlsplit(value).scheme not in ("http", "https"):
            raise serializers.ValidationError("Only http and https links are allowed.")
        return value


class ConvertIdeaSerializer(serializers.Serializer):
    """Optional overrides; whatever is missing is taken from the idea."""

    title = serializers.CharField(max_length=200, required=False)
    description = serializers.CharField(max_length=5000, required=False, allow_blank=True)
    content_type = serializers.ChoiceField(choices=ContentType.choices, required=False)
    content_pillar = SelectablePillarField(required=False)

    def validate(self, attrs):
        idea = self.context["idea"]
        pillar = attrs.get("content_pillar") or idea.content_pillar
        content_type = attrs.get("content_type") or idea.content_type

        errors = {}
        if not content_type:
            errors["content_type"] = "The idea has no content type. Choose one."
        if pillar is None:
            errors["content_pillar"] = "The idea has no pillar. Choose one."
        elif pillar.is_deleted:
            errors["content_pillar"] = "The idea's pillar was deleted. Choose another one."
        if errors:
            raise serializers.ValidationError(errors)

        return {
            "idea": idea,
            "title": attrs.get("title") or idea.title,
            "description": attrs.get("description", idea.description),
            "content_type": content_type,
            "content_pillar": pillar,
        }

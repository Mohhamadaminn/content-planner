from datetime import timedelta

from django.http import Http404
from django.utils.dateparse import parse_datetime
from rest_framework import mixins, status
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import GenericViewSet, ModelViewSet

from common.pagination import StandardPagination
from ideas.selectors import ideas_for

from . import services
from .models import Content
from .selectors import (
    BOARD_PUBLISHED_DAYS,
    board_contents,
    calendar_contents,
    contents_for,
    history_for,
    media_for,
)
from .serializers import (
    CalendarItemSerializer,
    ContentCardSerializer,
    ContentSerializer,
    ContentStatusHistorySerializer,
    ConvertIdeaSerializer,
    MediaLinkSerializer,
    MoveSerializer,
)


CALENDAR_MAX_RANGE = timedelta(days=93)


def parse_calendar_bound(params, name):
    """An ISO 8601 datetime with an explicit offset, for example 2026-12-21T20:30:00Z.

    The day boundaries belong to the client (the user's own timezone), so a
    value without an offset is refused instead of being guessed.
    """
    raw = params.get(name)
    if not raw:
        raise ValidationError({name: "This query parameter is required."})
    try:
        value = parse_datetime(raw)
    except ValueError:
        value = None
    if value is None or value.tzinfo is None:
        raise ValidationError(
            {name: "Use an ISO 8601 datetime with an offset, like 2026-12-21T20:30:00Z."}
        )
    return value


class ContentViewSet(ModelViewSet):
    serializer_class = ContentSerializer
    pagination_class = StandardPagination

    def get_queryset(self):
        contents = contents_for(self.request.user)
        if self.action != "list":
            return contents
        params = self.request.query_params
        if "status" in params:
            if params["status"] not in Content.Status.values:
                raise ValidationError({"status": "Unknown status."})
            contents = contents.filter(status=params["status"])
        if "content_pillar" in params:
            try:
                contents = contents.filter(content_pillar_id=int(params["content_pillar"]))
            except ValueError:
                raise ValidationError({"content_pillar": "Must be an integer."})
        return contents

    def perform_create(self, serializer):
        serializer.instance = services.create_content(
            user=self.request.user, **serializer.validated_data
        )

    def perform_destroy(self, instance):
        instance.soft_delete()

    @action(detail=False, methods=["get"])
    def board(self, request):
        columns = board_contents(request.user)
        return Response(
            {
                "published_window_days": BOARD_PUBLISHED_DAYS,
                "columns": [
                    {
                        "status": column_status,
                        "contents": ContentCardSerializer(cards, many=True).data,
                    }
                    for column_status, cards in columns.items()
                ],
            }
        )

    @action(detail=False, methods=["get"])
    def calendar(self, request):
        start = parse_calendar_bound(request.query_params, "from")
        end = parse_calendar_bound(request.query_params, "to")
        if end <= start:
            raise ValidationError({"to": "Must be after from."})
        if end - start > CALENDAR_MAX_RANGE:
            raise ValidationError(
                {"to": f"The range cannot be longer than {CALENDAR_MAX_RANGE.days} days."}
            )
        items = calendar_contents(request.user, start, end)
        return Response(CalendarItemSerializer(items, many=True).data)

    @action(detail=True, methods=["post"])
    def move(self, request, pk=None):
        content = self.get_object()
        serializer = MoveSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            content = services.move_content(
                user=request.user,
                content_id=content.pk,
                to_status=data["status"],
                position=data.get("position"),
                note=data["note"],
            )
        except Content.DoesNotExist:  # deleted a moment ago
            raise Http404
        content = contents_for(request.user).get(pk=content.pk)
        return Response(ContentSerializer(content, context=self.get_serializer_context()).data)

    @action(detail=True, methods=["get"])
    def history(self, request, pk=None):
        entries = history_for(self.get_object())
        return Response(ContentStatusHistorySerializer(entries, many=True).data)

    @action(detail=True, methods=["get", "post"], url_path="media")
    def media(self, request, pk=None):
        content = self.get_object()
        if request.method == "GET":
            return Response(MediaLinkSerializer(content.media.all(), many=True).data)
        serializer = MediaLinkSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(content=content)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class MediaLinkViewSet(
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    GenericViewSet,
):
    serializer_class = MediaLinkSerializer

    def get_queryset(self):
        return media_for(self.request.user)


class ConvertIdeaView(APIView):
    def post(self, request, pk):
        idea = get_object_or_404(ideas_for(request.user), pk=pk)
        serializer = ConvertIdeaSerializer(
            data=request.data, context={"request": request, "idea": idea}
        )
        serializer.is_valid(raise_exception=True)
        content = services.create_content(user=request.user, **serializer.validated_data)
        content = contents_for(request.user).get(pk=content.pk)
        return Response(
            ContentSerializer(content, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

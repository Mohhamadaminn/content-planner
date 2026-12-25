from django.http import Http404
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from . import services
from .models import Idea
from .selectors import ideas_for, pillars_for
from .serializers import ContentPillarSerializer, IdeaSerializer, ReorderPillarsSerializer


class IdeaPagination(PageNumberPagination):
    page_size = 20


class OwnedSoftDeleteViewSet(ModelViewSet):
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def perform_destroy(self, instance):
        instance.soft_delete()


class ContentPillarViewSet(OwnedSoftDeleteViewSet):
    serializer_class = ContentPillarSerializer

    def get_queryset(self):
        return pillars_for(self.request.user)

    def perform_create(self, serializer):
        serializer.instance = services.create_pillar(
            user=self.request.user, **serializer.validated_data
        )

    def perform_update(self, serializer):
        with services.serialize_pillar_writes(self.request.user):
            instance = pillars_for(self.request.user).filter(pk=serializer.instance.pk).first()
            if instance is None:
                raise Http404
            serializer.instance = instance
            super().perform_update(serializer)

    def perform_destroy(self, instance):
        with services.serialize_pillar_writes(self.request.user):
            current = pillars_for(self.request.user).filter(pk=instance.pk).first()
            if current is None:
                raise Http404
            current.soft_delete()

    @action(detail=False, methods=["post"])
    def reorder(self, request):
        serializer = ReorderPillarsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            pillars = services.reorder_pillars(
                user=request.user, ids=serializer.validated_data["ids"]
            )
        except services.PillarOrderError as error:
            raise ValidationError({"ids": str(error)}) from error
        return Response(ContentPillarSerializer(pillars, many=True).data)


class IdeaViewSet(OwnedSoftDeleteViewSet):
    serializer_class = IdeaSerializer
    pagination_class = IdeaPagination

    def get_queryset(self):
        ideas = ideas_for(self.request.user)
        if self.action != "list":
            return ideas
        params = self.request.query_params
        if "status" in params:
            if params["status"] not in Idea.Status.values:
                raise ValidationError({"status": "Unknown status."})
            ideas = ideas.filter(status=params["status"])
        return ideas

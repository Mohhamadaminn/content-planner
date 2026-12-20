from rest_framework.exceptions import ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.viewsets import ModelViewSet

from .models import Idea
from .selectors import ideas_for, pillars_for
from .serializers import ContentPillarSerializer, IdeaSerializer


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

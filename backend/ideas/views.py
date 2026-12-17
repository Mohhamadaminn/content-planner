from rest_framework.pagination import PageNumberPagination
from rest_framework.viewsets import ModelViewSet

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
        return ideas_for(self.request.user)

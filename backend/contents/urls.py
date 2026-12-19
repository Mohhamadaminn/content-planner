from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("contents", views.ContentViewSet, basename="content")
router.register("media", views.MediaLinkViewSet, basename="media")

urlpatterns = [
    path("ideas/<int:pk>/convert/", views.ConvertIdeaView.as_view(), name="idea-convert"),
    *router.urls,
]

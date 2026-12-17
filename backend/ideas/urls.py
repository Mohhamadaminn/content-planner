from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("pillars", views.ContentPillarViewSet, basename="pillar")
router.register("ideas", views.IdeaViewSet, basename="idea")

urlpatterns = router.urls

from .models import ContentPillar, Idea


def pillars_for(user):
    """The user's pillars that have not been deleted."""
    return ContentPillar.objects.filter(user=user, deleted_at__isnull=True)


def ideas_for(user):
    """The user's ideas that have not been deleted."""
    return Idea.objects.filter(user=user, deleted_at__isnull=True).select_related(
        "content_pillar"
    )

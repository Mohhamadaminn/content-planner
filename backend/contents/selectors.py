from datetime import timedelta

from django.db.models import Q
from django.utils import timezone

from .models import Content, ContentStatusHistory, MediaLink

BOARD_PUBLISHED_DAYS = 30


def contents_for(user):
    """The user's contents that have not been deleted."""
    return Content.objects.filter(user=user, deleted_at__isnull=True).select_related(
        "content_pillar"
    )


def board_contents(user):
    """Cards for the Kanban board, grouped by status in column order.

    Published cards are limited to the last BOARD_PUBLISHED_DAYS days and
    sorted newest first; the other columns follow the manual position.
    """
    cutoff = timezone.now() - timedelta(days=BOARD_PUBLISHED_DAYS)
    cards = contents_for(user).filter(
        Q(status__in=Content.POSITIONED_STATUSES)
        | Q(status=Content.Status.PUBLISHED, published_at__gte=cutoff)
    )
    columns = {status: [] for status in Content.Status.values}
    for card in cards.order_by("position", "id"):
        columns[card.status].append(card)
    columns[Content.Status.PUBLISHED].sort(key=lambda card: card.published_at, reverse=True)
    return columns


def history_for(content):
    return ContentStatusHistory.objects.filter(content=content)


def media_for(user):
    return MediaLink.objects.filter(content__user=user, content__deleted_at__isnull=True)

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Max
from django.utils import timezone

from .models import Content, ContentStatusHistory

Status = Content.Status


def _lock_board(user):
    """Serialise every change of one user's board.

    Positions are computed from the current state of a column, so two requests
    of the same user must never do that at the same time.
    """
    get_user_model().objects.select_for_update().filter(pk=user.pk).first()


def _column(user, status, exclude_id=None):
    contents = Content.objects.filter(user=user, status=status, deleted_at__isnull=True)
    if exclude_id is not None:
        contents = contents.exclude(pk=exclude_id)
    return list(contents.order_by("position", "id").values_list("id", "position"))


@transaction.atomic
def create_content(*, user, **fields):
    """Create a content at the end of the Planning column."""
    _lock_board(user)
    last = Content.objects.filter(
        user=user, status=Status.PLANNING, deleted_at__isnull=True
    ).aggregate(last=Max("position"))["last"]
    content = Content.objects.create(
        user=user,
        status=Status.PLANNING,
        position=0 if last is None else last + 1,
        **fields,
    )
    ContentStatusHistory.objects.create(
        content=content, from_status=None, to_status=Status.PLANNING, changed_by=user
    )
    return content


@transaction.atomic
def move_content(*, user, content_id, to_status, position=None, note=""):
    """Move a card to a column, optionally to a given position in it.

    Raises Content.DoesNotExist if the user has no such active content.
    Status changes are recorded in the history; a reorder inside a column is not.
    """
    _lock_board(user)
    content = Content.objects.select_for_update().get(
        pk=content_id, user=user, deleted_at__isnull=True
    )
    from_status = content.status

    if to_status == Status.PUBLISHED:
        if from_status == Status.PUBLISHED:
            return content  # nothing to do, and the published time must not change
        content.published_at = timezone.now()
        content.position = 0
    else:
        column = _column(user, to_status, exclude_id=content.pk)
        index = len(column) if position is None else min(position, len(column))
        ids = [pk for pk, _ in column]
        ids.insert(index, content.pk)
        # Renumber the column; the moved card itself is saved below.
        changed = [
            Content(pk=pk, position=number)
            for number, pk in enumerate(ids)
            if pk != content.pk and dict(column)[pk] != number
        ]
        if changed:
            Content.objects.bulk_update(changed, ["position"])
        content.position = index
        content.published_at = None

    content.status = to_status
    content.save(update_fields=["status", "position", "published_at", "updated_at"])
    if from_status != to_status:
        ContentStatusHistory.objects.create(
            content=content,
            from_status=from_status,
            to_status=to_status,
            changed_by=user,
            note=note,
        )
    return content

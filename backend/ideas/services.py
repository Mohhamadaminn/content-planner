from contextlib import contextmanager

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Max
from django.utils import timezone

from .models import ContentPillar
from .selectors import pillars_for


class PillarOrderError(ValueError):
    pass


@contextmanager
def serialize_pillar_writes(user):
    with transaction.atomic():
        get_user_model().objects.select_for_update().get(pk=user.pk)
        yield


def create_pillar(*, user, **fields):
    with serialize_pillar_writes(user):
        if "order" not in fields:
            maximum = pillars_for(user).aggregate(maximum=Max("order"))["maximum"]
            fields["order"] = 0 if maximum is None else maximum + 1
        return ContentPillar.objects.create(user=user, **fields)


def reorder_pillars(*, user, ids):
    if len(ids) != len(set(ids)):
        raise PillarOrderError("Each active pillar must appear exactly once.")

    with serialize_pillar_writes(user):
        pillars = list(
            pillars_for(user).select_for_update().order_by("order", "id")
        )
        by_id = {pillar.pk: pillar for pillar in pillars}
        if len(ids) != len(pillars) or set(ids) != set(by_id):
            raise PillarOrderError("The list must contain every active pillar exactly once.")

        updated_at = timezone.now()
        changed = []
        ordered = []
        for position, pillar_id in enumerate(ids):
            pillar = by_id[pillar_id]
            ordered.append(pillar)
            if pillar.order != position:
                pillar.order = position
                pillar.updated_at = updated_at
                changed.append(pillar)

        if changed:
            ContentPillar.objects.bulk_update(changed, ["order", "updated_at"])

        return ordered

class PartialSaveMixin:
    """Save only the submitted fields.

    A full save() from a stale instance would overwrite concurrent changes,
    for example bring a just deleted object back.
    """

    def update(self, instance, validated_data):
        for field, value in validated_data.items():
            setattr(instance, field, value)
        instance.save(update_fields=[*validated_data, "updated_at"])
        return instance

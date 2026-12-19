class PartialSaveMixin:
    """Save only the submitted fields.

    A full save() from a stale instance would overwrite concurrent changes,
    for example bring a just deleted object back.
    """

    def update(self, instance, validated_data):
        for field, value in validated_data.items():
            setattr(instance, field, value)
        fields = list(validated_data)
        if hasattr(instance, "updated_at"):
            fields.append("updated_at")
        instance.save(update_fields=fields)
        return instance

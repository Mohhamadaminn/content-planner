from django.db import migrations, models

OLD_TO_NEW = {
    "sun": "female-1",
    "leaf": "male-1",
    "wave": "female-2",
    "star": "male-2",
    "moon": "female-3",
    "flower": "male-3",
}


def forwards(apps, schema_editor):
    User = apps.get_model("accounts", "User")
    users = User.objects.using(schema_editor.connection.alias)
    for old, new in OLD_TO_NEW.items():
        users.filter(avatar=old).update(avatar=new)


def backwards(apps, schema_editor):
    """Presets without an old counterpart fall back to "sun"."""
    User = apps.get_model("accounts", "User")
    users = User.objects.using(schema_editor.connection.alias)
    for old, new in OLD_TO_NEW.items():
        users.filter(avatar=new).update(avatar=old)
    users.exclude(avatar__in=OLD_TO_NEW).update(avatar="sun")


class Migration(migrations.Migration):
    dependencies = [("accounts", "0002_user_avatar_user_home_view_user_onboarding_completed")]

    operations = [
        migrations.AlterField(
            model_name="user",
            name="avatar",
            field=models.CharField(
                choices=[("female-1", "Female 1"), ("female-2", "Female 2"), ("female-3", "Female 3"), ("female-4", "Female 4"), ("female-5", "Female 5"), ("female-6", "Female 6"), ("male-1", "Male 1"), ("male-2", "Male 2"), ("male-3", "Male 3"), ("male-4", "Male 4"), ("male-5", "Male 5"), ("male-6", "Male 6")],
                default="female-1",
                max_length=20,
            ),
        ),
        migrations.RunPython(forwards, backwards),
    ]

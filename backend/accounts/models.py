from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db.models.functions import Lower

from common.models import TimeStampedModel

from .managers import UserManager


class User(AbstractUser, TimeStampedModel):
    class HomeView(models.TextChoices):
        DASHBOARD = "dashboard", "Dashboard"
        BOARD = "board", "Board"
        IDEAS = "ideas", "Ideas"
        CALENDAR = "calendar", "Calendar"

    class Avatar(models.TextChoices):
        SUN = "sun", "Sun"
        LEAF = "leaf", "Leaf"
        WAVE = "wave", "Wave"
        STAR = "star", "Star"
        MOON = "moon", "Moon"
        FLOWER = "flower", "Flower"

    username = None
    first_name = None
    last_name = None
    date_joined = None  # replaced by created_at

    email = models.EmailField("email address", unique=True)
    full_name = models.CharField(max_length=150)
    instagram_username = models.CharField(max_length=30, blank=True)
    home_view = models.CharField(
        max_length=20, choices=HomeView.choices, default=HomeView.DASHBOARD
    )
    avatar = models.CharField(max_length=20, choices=Avatar.choices, default=Avatar.SUN)
    onboarding_completed = models.BooleanField(default=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    objects = UserManager()

    class Meta:
        constraints = [
            models.UniqueConstraint(Lower("email"), name="accounts_user_email_ci_unique"),
        ]

    def __str__(self):
        return self.email

    def clean(self):
        super().clean()
        self.email = UserManager.normalize_email(self.email)

    def save(self, *args, **kwargs):
        self.email = UserManager.normalize_email(self.email)
        super().save(*args, **kwargs)

    def get_full_name(self):
        return self.full_name

    def get_short_name(self):
        return self.full_name

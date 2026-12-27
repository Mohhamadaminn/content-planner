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
        FEMALE_1 = "female-1", "Female 1"
        FEMALE_2 = "female-2", "Female 2"
        FEMALE_3 = "female-3", "Female 3"
        FEMALE_4 = "female-4", "Female 4"
        FEMALE_5 = "female-5", "Female 5"
        FEMALE_6 = "female-6", "Female 6"
        MALE_1 = "male-1", "Male 1"
        MALE_2 = "male-2", "Male 2"
        MALE_3 = "male-3", "Male 3"
        MALE_4 = "male-4", "Male 4"
        MALE_5 = "male-5", "Male 5"
        MALE_6 = "male-6", "Male 6"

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
    avatar = models.CharField(max_length=20, choices=Avatar.choices, default=Avatar.FEMALE_1)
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

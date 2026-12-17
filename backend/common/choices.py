from django.db import models


class ContentType(models.TextChoices):
    REEL = "Reel", "Reel"
    CAROUSEL = "Carousel", "Carousel"
    POST = "Post", "Post"
    STORY = "Story", "Story"
    OTHER = "Other", "Other"

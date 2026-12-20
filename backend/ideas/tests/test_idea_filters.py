from django.urls import reverse
from rest_framework import status

from ideas.models import Idea

from .test_api import BaseTestCase


class IdeaStatusFilterTests(BaseTestCase):
    def setUp(self):
        super().setUp()  # one Raw idea ("Coffee") of the user
        Idea.objects.create(user=self.user, title="Review me", status=Idea.Status.UNDER_REVIEW)
        Idea.objects.create(user=self.other, title="Theirs", status=Idea.Status.UNDER_REVIEW)
        Idea.objects.create(
            user=self.user, title="Deleted", status=Idea.Status.UNDER_REVIEW
        ).soft_delete()
        self.url = reverse("idea-list")

    def titles(self, response):
        return [idea["title"] for idea in response.data["results"]]

    def test_filters_by_status_and_reports_the_count(self):
        review = self.client.get(self.url, {"status": "UnderReview"})
        raw = self.client.get(self.url, {"status": "Raw"})

        self.assertEqual(review.status_code, status.HTTP_200_OK)
        self.assertEqual(self.titles(review), ["Review me"])
        self.assertEqual(review.data["count"], 1)
        self.assertEqual(self.titles(raw), ["Coffee"])

    def test_without_the_filter_every_active_idea_is_listed(self):
        response = self.client.get(self.url)

        self.assertEqual(response.data["count"], 2)

    def test_unknown_or_empty_status_is_rejected(self):
        for value in ("Nope", "raw", ""):
            with self.subTest(value=value):
                response = self.client.get(self.url, {"status": value})
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_filtered_list_uses_two_queries(self):
        with self.assertNumQueries(2):  # count + one joined select
            self.client.get(self.url, {"status": "Raw"})

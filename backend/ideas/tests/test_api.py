from django.contrib.auth import get_user_model
from django.db.models import RestrictedError
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from ideas.models import ContentPillar, Idea
from ideas.serializers import IdeaSerializer

User = get_user_model()


def make_user(email):
    return User.objects.create_user(email=email, password="a-Str0ng-test-pass", full_name="U")


class BaseTestCase(APITestCase):
    def setUp(self):
        self.user = make_user("sara@example.com")
        self.other = make_user("other@example.com")
        self.pillar = ContentPillar.objects.create(user=self.user, title="Brewing")
        self.other_pillar = ContentPillar.objects.create(user=self.other, title="Secret")
        self.idea = Idea.objects.create(user=self.user, title="Coffee", content_pillar=self.pillar)
        self.other_idea = Idea.objects.create(user=self.other, title="Private")
        self.client.force_authenticate(self.user)


class AccessTests(BaseTestCase):
    def test_anonymous_requests_are_rejected(self):
        self.client.force_authenticate(None)
        for name in ("pillar-list", "idea-list"):
            with self.subTest(name=name):
                response = self.client.get(reverse(name))
                self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_anonymous_cannot_reorder_pillars(self):
        self.client.force_authenticate(None)

        response = self.client.post(reverse("pillar-reorder"), {"ids": []}, format="json")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_lists_contain_only_own_objects(self):
        pillars = self.client.get(reverse("pillar-list")).data
        ideas = self.client.get(reverse("idea-list")).data["results"]

        self.assertEqual([p["id"] for p in pillars], [self.pillar.id])
        self.assertEqual([i["id"] for i in ideas], [self.idea.id])

    def test_other_users_objects_are_not_found(self):
        urls = [
            reverse("pillar-detail", args=[self.other_pillar.id]),
            reverse("idea-detail", args=[self.other_idea.id]),
        ]
        for url in urls:
            responses = [
                self.client.get(url),
                self.client.patch(url, {"title": "hacked"}, format="json"),
                self.client.delete(url),
            ]
            for response in responses:
                self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.other_idea.refresh_from_db()
        self.assertEqual(self.other_idea.title, "Private")
        self.assertIsNone(self.other_idea.deleted_at)

    def test_other_users_pillar_cannot_be_used(self):
        create = self.client.post(
            reverse("idea-list"),
            {"title": "x", "content_pillar": self.other_pillar.id},
            format="json",
        )
        update = self.client.patch(
            reverse("idea-detail", args=[self.idea.id]),
            {"content_pillar": self.other_pillar.id},
            format="json",
        )

        self.assertEqual(create.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(update.status_code, status.HTTP_400_BAD_REQUEST)


class PillarTests(BaseTestCase):
    def test_create_assigns_current_user(self):
        response = self.client.post(
            reverse("pillar-list"),
            {"title": "New", "color": "#8B5E3C", "user": self.other.id},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(ContentPillar.objects.get(id=response.data["id"]).user, self.user)

    def test_create_appends_when_order_is_not_supplied(self):
        response = self.client.post(reverse("pillar-list"), {"title": "Next"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["order"], self.pillar.order + 1)

    def test_reorder_updates_all_owned_active_pillars_atomically(self):
        first = ContentPillar.objects.create(user=self.user, title="First", order=5)
        deleted = ContentPillar.objects.create(user=self.user, title="Deleted", order=6)
        deleted.soft_delete()

        response = self.client.post(
            reverse("pillar-reorder"), {"ids": [first.id, self.pillar.id]}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([pillar["id"] for pillar in response.data], [first.id, self.pillar.id])
        first.refresh_from_db()
        self.pillar.refresh_from_db()
        self.other_pillar.refresh_from_db()
        self.assertEqual(first.order, 0)
        self.assertEqual(self.pillar.order, 1)
        self.assertEqual(self.other_pillar.order, 0)
        self.assertIsNotNone(deleted.deleted_at)

    def test_reorder_rejects_duplicate_missing_and_foreign_ids_without_changes(self):
        first = ContentPillar.objects.create(user=self.user, title="First", order=1)
        original = {self.pillar.id: self.pillar.order, first.id: first.order}

        for ids in (
            [self.pillar.id, self.pillar.id],
            [self.pillar.id],
            [self.pillar.id, self.other_pillar.id],
        ):
            with self.subTest(ids=ids):
                response = self.client.post(
                    reverse("pillar-reorder"), {"ids": ids}, format="json"
                )
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        self.pillar.refresh_from_db()
        first.refresh_from_db()
        self.assertEqual(
            {self.pillar.id: self.pillar.order, first.id: first.order}, original
        )

    def test_reorder_accepts_an_empty_active_list(self):
        self.client.force_authenticate(make_user("empty@example.com"))

        response = self.client.post(reverse("pillar-reorder"), {"ids": []}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [])

    def test_invalid_color_and_negative_order_are_rejected(self):
        for data in ({"color": "red"}, {"color": "#12345"}, {"order": -1}):
            with self.subTest(data=data):
                response = self.client.post(
                    reverse("pillar-list"), {"title": "New", **data}, format="json"
                )
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_list_is_sorted_by_order(self):
        first = ContentPillar.objects.create(user=self.user, title="First", order=0)
        self.pillar.order = 5
        self.pillar.save()

        response = self.client.get(reverse("pillar-list"))

        self.assertEqual([p["id"] for p in response.data], [first.id, self.pillar.id])

    def test_delete_is_soft_and_idea_keeps_the_pillar(self):
        response = self.client.delete(reverse("pillar-detail", args=[self.pillar.id]))

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.pillar.refresh_from_db()
        self.assertIsNotNone(self.pillar.deleted_at)
        self.assertEqual(self.client.get(reverse("pillar-list")).data, [])
        idea = self.client.get(reverse("idea-detail", args=[self.idea.id])).data
        self.assertEqual(idea["content_pillar"], self.pillar.id)
        self.assertTrue(idea["content_pillar_detail"]["is_deleted"])

    def test_deleted_pillar_is_only_allowed_where_already_used(self):
        self.pillar.soft_delete()

        keep = self.client.patch(
            reverse("idea-detail", args=[self.idea.id]),
            {"content_pillar": self.pillar.id, "title": "Edited"},
            format="json",
        )
        new = self.client.post(
            reverse("idea-list"),
            {"title": "x", "content_pillar": self.pillar.id},
            format="json",
        )

        self.assertEqual(keep.status_code, status.HTTP_200_OK)
        self.assertEqual(new.status_code, status.HTTP_400_BAD_REQUEST)

    def test_pillar_in_use_cannot_be_hard_deleted(self):
        with self.assertRaises(RestrictedError):
            self.pillar.delete()

    def test_deleting_a_user_removes_their_pillars_and_ideas(self):
        self.user.delete()

        self.assertFalse(ContentPillar.objects.filter(id=self.pillar.id).exists())
        self.assertFalse(Idea.objects.filter(id=self.idea.id).exists())


class IdeaTests(BaseTestCase):
    def test_create_uses_defaults(self):
        response = self.client.post(reverse("idea-list"), {"title": "Raw"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["status"], "Raw")
        self.assertEqual(response.data["priority"], 2)
        self.assertEqual(response.data["content_type"], "")
        self.assertIsNone(response.data["content_pillar"])
        self.assertIsNone(response.data["content_pillar_detail"])

    def test_invalid_values_are_rejected(self):
        for data in (
            {"title": ""},
            {"status": "Used"},
            {"priority": 9},
            {"content_type": "Video"},
            {"description": "x" * 5001},
        ):
            with self.subTest(data=list(data)):
                response = self.client.post(
                    reverse("idea-list"), {"title": "x", **data}, format="json"
                )
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_delete_is_soft(self):
        url = reverse("idea-detail", args=[self.idea.id])

        self.assertEqual(self.client.delete(url).status_code, status.HTTP_204_NO_CONTENT)

        self.assertEqual(self.client.get(url).status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Idea.objects.filter(id=self.idea.id).exists())

    def test_stale_update_does_not_restore_a_deleted_idea(self):
        stale = Idea.objects.get(id=self.idea.id)
        self.idea.soft_delete()

        IdeaSerializer().update(stale, {"title": "Edited"})

        self.idea.refresh_from_db()
        self.assertIsNotNone(self.idea.deleted_at)

    def test_list_is_paginated_without_n_plus_one_queries(self):
        for number in range(25):
            pillar = ContentPillar.objects.create(user=self.user, title=str(number))
            Idea.objects.create(user=self.user, title=str(number), content_pillar=pillar)

        with self.assertNumQueries(2):  # count + one joined select
            response = self.client.get(reverse("idea-list"))

        self.assertEqual(response.data["count"], 26)
        self.assertEqual(len(response.data["results"]), 20)

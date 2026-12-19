from datetime import datetime, timedelta, timezone as tz

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase

from contents import services
from contents.models import Content
from ideas.models import ContentPillar

User = get_user_model()
UTC = tz.utc
# 1 Dey 1405 starts at 2026-12-22 00:00 in Tehran, which is 20:30 UTC the day before
DAY_START = datetime(2026, 12, 21, 20, 30, tzinfo=UTC)


def make_user(email):
    return User.objects.create_user(email=email, password="a-Str0ng-test-pass", full_name="U")


class CalendarTests(APITestCase):
    def setUp(self):
        self.user = make_user("sara@example.com")
        self.other = make_user("other@example.com")
        self.pillar = ContentPillar.objects.create(user=self.user, title="P")
        self.other_pillar = ContentPillar.objects.create(user=self.other, title="Q")
        self.client.force_authenticate(self.user)
        self.url = reverse("content-calendar")

    def make(self, title, publish_at=None, user=None):
        user = user or self.user
        pillar = self.pillar if user == self.user else self.other_pillar
        return services.create_content(
            user=user, title=title, content_type="Reel", content_pillar=pillar, publish_at=publish_at
        )

    def get(self, start=DAY_START, end=DAY_START + timedelta(days=30), **params):
        query = {"from": start.isoformat(), "to": end.isoformat(), **params}
        return self.client.get(self.url, {k: v for k, v in query.items() if v is not None})

    def titles(self, response):
        return [item["title"] for item in response.data]

    def test_anonymous_requests_are_rejected(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.get().status_code, 401)

    def test_range_is_inclusive_at_the_start_and_exclusive_at_the_end(self):
        end = DAY_START + timedelta(days=1)
        self.make("before", DAY_START - timedelta(seconds=1))
        self.make("at start", DAY_START)
        self.make("late", end - timedelta(seconds=1))
        self.make("at end", end)

        response = self.get(end=end)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.titles(response), ["at start", "late"])

    def test_items_are_sorted_by_calendar_time(self):
        self.make("second", DAY_START + timedelta(hours=5))
        self.make("first", DAY_START + timedelta(hours=1))
        self.make("same time b", DAY_START + timedelta(hours=9))
        self.make("same time a", DAY_START + timedelta(hours=9))

        self.assertEqual(
            self.titles(self.get()), ["first", "second", "same time b", "same time a"]
        )

    def test_planned_time_is_used_until_published_then_the_real_time(self):
        planned = DAY_START + timedelta(days=2)
        actual = DAY_START + timedelta(days=5)
        content = self.make("Reel", planned)
        self.assertEqual(self.get(DAY_START, DAY_START + timedelta(days=3)).data[0]["calendar_at"][:10], "2026-12-23")

        services.move_content(user=self.user, content_id=content.id, to_status="Published")
        Content.objects.filter(id=content.id).update(published_at=actual)

        self.assertEqual(self.titles(self.get(DAY_START, DAY_START + timedelta(days=3))), [])
        found = self.get(DAY_START + timedelta(days=4), DAY_START + timedelta(days=6))
        self.assertEqual(self.titles(found), ["Reel"])
        self.assertEqual(found.data[0]["status"], "Published")

    def test_contents_without_a_time_are_not_listed(self):
        self.make("unscheduled")
        self.assertEqual(self.get().data, [])

    def test_deleted_and_other_users_contents_are_hidden(self):
        self.make("deleted", DAY_START).soft_delete()
        self.make("theirs", DAY_START, user=self.other)
        self.make("mine", DAY_START)

        self.assertEqual(self.titles(self.get()), ["mine"])

    def test_item_shape(self):
        self.make("Reel", DAY_START)

        item = self.get().data[0]

        self.assertEqual(
            set(item),
            {"id", "title", "content_type", "status", "position", "content_pillar",
             "content_pillar_detail", "publish_at", "published_at", "calendar_at"},
        )
        self.assertEqual(item["content_pillar_detail"]["title"], "P")
        self.assertEqual(item["status"], "Planning")

    def test_one_query_for_many_items(self):
        for number in range(12):
            pillar = ContentPillar.objects.create(user=self.user, title=str(number))
            services.create_content(
                user=self.user, title=str(number), content_type="Reel",
                content_pillar=pillar, publish_at=DAY_START + timedelta(hours=number),
            )

        with self.assertNumQueries(1):
            self.assertEqual(len(self.get().data), 12)

    def test_offsets_encoded_in_the_url_work(self):
        self.make("evening", datetime(2026, 12, 22, 19, 0, tzinfo=UTC))  # 22:30 in Tehran

        response = self.client.get(
            self.url + "?from=2026-12-22T00:00:00%2B03:30&to=2026-12-23T00:00:00%2B03:30"
        )

        self.assertEqual(self.titles(response), ["evening"])

    def test_invalid_parameters(self):
        iso = DAY_START.isoformat()
        cases = {
            "missing from": {"to": iso},
            "missing to": {"from": iso},
            "not a date": {"from": "yesterday", "to": iso},
            "impossible date": {"from": "2026-13-45T00:00:00Z", "to": iso},
            "date only": {"from": "2026-12-22", "to": "2026-12-23"},
            "no offset": {"from": "2026-12-22T00:00:00", "to": "2026-12-23T00:00:00"},
            "empty": {"from": "", "to": iso},
            "to not after from": {"from": iso, "to": iso},
            "to before from": {"from": iso, "to": (DAY_START - timedelta(days=1)).isoformat()},
            "range too long": {"from": iso, "to": (DAY_START + timedelta(days=94)).isoformat()},
        }
        for name, params in cases.items():
            with self.subTest(name=name):
                response = self.client.get(self.url, params)
                self.assertEqual(response.status_code, 400)

    def test_longest_allowed_range_is_accepted(self):
        response = self.get(end=DAY_START + timedelta(days=93))
        self.assertEqual(response.status_code, 200)

import threading
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db import IntegrityError, connection, transaction
from django.db.models import RestrictedError
from django.test import TransactionTestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from contents import services
from contents.models import Content, ContentStatusHistory, MediaLink
from ideas.models import ContentPillar, Idea

User = get_user_model()
S = Content.Status


def make_user(email):
    return User.objects.create_user(email=email, password="a-Str0ng-test-pass", full_name="U")


class BaseTestCase(APITestCase):
    def setUp(self):
        self.user = make_user("sara@example.com")
        self.other = make_user("other@example.com")
        self.pillar = ContentPillar.objects.create(user=self.user, title="Brewing")
        self.other_pillar = ContentPillar.objects.create(user=self.other, title="Secret")
        self.client.force_authenticate(self.user)

    def make(self, title="C", user=None, **extra):
        user = user or self.user
        extra.setdefault("content_pillar", self.pillar if user == self.user else self.other_pillar)
        extra.setdefault("content_type", "Reel")
        return services.create_content(user=user, title=title, **extra)

    def move(self, content, to, **data):
        return self.client.post(
            reverse("content-move", args=[content.id]), {"status": to, **data}, format="json"
        )

    def column(self, status_, user=None):
        return list(
            Content.objects.filter(
                user=user or self.user, status=status_, deleted_at__isnull=True
            )
            .order_by("position", "id")
            .values_list("title", flat=True)
        )


class AccessTests(BaseTestCase):
    def test_anonymous_requests_are_rejected(self):
        self.client.force_authenticate(None)
        for name in ("content-list", "content-board"):
            self.assertEqual(self.client.get(reverse(name)).status_code, 401)

    def test_other_users_objects_are_not_found(self):
        content = self.make("Theirs", user=self.other)
        media = MediaLink.objects.create(content=content, url="https://example.com/a")
        idea = Idea.objects.create(user=self.other, title="Idea")
        requests = [
            ("get", reverse("content-detail", args=[content.id]), None),
            ("patch", reverse("content-detail", args=[content.id]), {"title": "x"}),
            ("delete", reverse("content-detail", args=[content.id]), None),
            ("post", reverse("content-move", args=[content.id]), {"status": "Ready"}),
            ("get", reverse("content-history", args=[content.id]), None),
            ("get", reverse("content-media", args=[content.id]), None),
            ("post", reverse("content-media", args=[content.id]), {"url": "https://a.io"}),
            ("get", reverse("media-detail", args=[media.id]), None),
            ("patch", reverse("media-detail", args=[media.id]), {"name": "x"}),
            ("delete", reverse("media-detail", args=[media.id]), None),
            ("post", reverse("idea-convert", args=[idea.id]), {}),
        ]
        for method, url, data in requests:
            with self.subTest(method=method, url=url):
                response = getattr(self.client, method)(url, data, format="json")
                self.assertEqual(response.status_code, 404)
        content.refresh_from_db()
        self.assertEqual((content.title, content.status), ("Theirs", S.PLANNING))
        self.assertTrue(MediaLink.objects.filter(id=media.id).exists())

    def test_other_users_pillar_cannot_be_used(self):
        mine = self.make()
        create = self.client.post(
            reverse("content-list"),
            {"title": "x", "content_type": "Reel", "content_pillar": self.other_pillar.id},
            format="json",
        )
        update = self.client.patch(
            reverse("content-detail", args=[mine.id]),
            {"content_pillar": self.other_pillar.id},
            format="json",
        )
        self.assertEqual((create.status_code, update.status_code), (400, 400))


class CrudTests(BaseTestCase):
    def post(self, **extra):
        data = {"title": "New", "content_type": "Reel", "content_pillar": self.pillar.id}
        return self.client.post(reverse("content-list"), {**data, **extra}, format="json")

    def test_create_starts_in_planning_at_the_end_with_history(self):
        self.make("First")
        response = self.post(status="Ready", position=9, idea=1, user=self.other.id)

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], "Planning")
        self.assertEqual(response.data["position"], 1)
        self.assertIsNone(response.data["idea"])
        content = Content.objects.get(id=response.data["id"])
        self.assertEqual(content.user, self.user)
        entry = ContentStatusHistory.objects.get(content=content)
        self.assertEqual((entry.from_status, entry.to_status, entry.changed_by), (None, "Planning", self.user))

    def test_required_and_invalid_fields(self):
        cases = [
            {"content_pillar": None},
            {"content_type": ""},
            {"content_type": "Video"},
            {"title": ""},
            {"caption": "x" * 2201},
            {"published_at": timezone.now().isoformat()},
        ]
        for case in cases:
            with self.subTest(case=list(case)):
                self.assertEqual(self.post(**case).status_code, 400)
        data = {"title": "x", "content_type": "Reel"}
        response = self.client.post(reverse("content-list"), data, format="json")
        self.assertEqual(response.status_code, 400)  # pillar is required

    def test_patch_cannot_change_status_or_position(self):
        content = self.make()
        response = self.client.patch(
            reverse("content-detail", args=[content.id]),
            {"status": "Ready", "position": 7, "title": "Edited"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        content.refresh_from_db()
        self.assertEqual((content.title, content.status, content.position), ("Edited", S.PLANNING, 0))

    def test_published_at_rules(self):
        content = self.make()
        url = reverse("content-detail", args=[content.id])
        stamp = (timezone.now() - timedelta(days=1)).isoformat()

        planned = self.client.patch(url, {"published_at": stamp}, format="json")
        self.move(content, "Published")
        edited = self.client.patch(url, {"published_at": stamp}, format="json")
        cleared = self.client.patch(url, {"published_at": None}, format="json")

        self.assertEqual(planned.status_code, 400)
        self.assertEqual(edited.status_code, 200)
        self.assertEqual(cleared.status_code, 400)
        content.refresh_from_db()
        self.assertEqual(content.published_at.isoformat()[:16], stamp[:16])

    def test_delete_is_soft_and_removes_it_from_the_lists(self):
        content = self.make()
        url = reverse("content-detail", args=[content.id])

        self.assertEqual(self.client.delete(url).status_code, 204)

        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.move(content, "Ready").status_code, 404)
        self.assertEqual(self.client.get(reverse("content-list")).data["count"], 0)
        self.assertTrue(Content.objects.filter(id=content.id).exists())

    def test_stale_patch_does_not_restore_a_deleted_content(self):
        stale = Content.objects.get(id=self.make().id)
        Content.objects.get(id=stale.id).soft_delete()
        from contents.serializers import ContentSerializer

        ContentSerializer().update(stale, {"title": "Edited"})

        self.assertIsNotNone(Content.objects.get(id=stale.id).deleted_at)

    def test_list_filters_and_pagination(self):
        other_pillar = ContentPillar.objects.create(user=self.user, title="Other")
        a = self.make("A")
        self.make("B", content_pillar=other_pillar)
        self.move(a, "Ready")
        url = reverse("content-list")

        by_status = self.client.get(url, {"status": "Ready"}).data["results"]
        by_pillar = self.client.get(url, {"content_pillar": other_pillar.id}).data["results"]

        self.assertEqual([c["title"] for c in by_status], ["A"])
        self.assertEqual([c["title"] for c in by_pillar], ["B"])
        self.assertEqual(self.client.get(url, {"status": "Nope"}).status_code, 400)
        self.assertEqual(self.client.get(url, {"content_pillar": "x"}).status_code, 400)

    def test_list_has_no_n_plus_one(self):
        for number in range(25):
            self.make(str(number), content_pillar=ContentPillar.objects.create(user=self.user, title=str(number)))

        with self.assertNumQueries(2):
            response = self.client.get(reverse("content-list"))

        self.assertEqual((response.data["count"], len(response.data["results"])), (25, 20))

    def test_database_rejects_inconsistent_published_at(self):
        content = self.make()
        for status_, published_at in ((S.PLANNING, timezone.now()), (S.PUBLISHED, None)):
            with self.subTest(status=status_), self.assertRaises(IntegrityError), transaction.atomic():
                Content.objects.filter(id=content.id).update(status=status_, published_at=published_at)

    def test_pillar_in_use_cannot_be_hard_deleted(self):
        self.make()
        with self.assertRaises(RestrictedError):
            self.pillar.delete()

    def test_deleting_a_user_removes_everything(self):
        content = self.make()
        MediaLink.objects.create(content=content, url="https://example.com/a")

        self.user.delete()

        self.assertFalse(Content.objects.exists() or MediaLink.objects.exists())
        self.assertFalse(ContentStatusHistory.objects.exists())


class MoveTests(BaseTestCase):
    def test_move_between_columns_and_position(self):
        a, b, c = self.make("A"), self.make("B"), self.make("C")
        for card in (a, b, c):
            self.move(card, "Scripting")  # appended in this order
        d = self.make("D")

        response = self.move(d, "Scripting", position=1, note="Script first")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], "Scripting")
        self.assertEqual(response.data["position"], 1)
        self.assertEqual(self.column(S.SCRIPTING), ["A", "D", "B", "C"])
        positions = Content.objects.filter(status=S.SCRIPTING).order_by("position").values_list("position", flat=True)
        self.assertEqual(list(positions), [0, 1, 2, 3])
        entry = d.status_history.first()
        self.assertEqual((entry.from_status, entry.to_status, entry.note), ("Planning", "Scripting", "Script first"))

    def test_position_is_clamped_and_defaults_to_the_end(self):
        a, b, c = self.make("A"), self.make("B"), self.make("C")

        self.move(a, "Ready", position=99)
        self.move(b, "Ready")
        self.move(c, "Ready", position=0)

        self.assertEqual(self.column(S.READY), ["C", "A", "B"])

    def test_reorder_inside_a_column_is_not_recorded_in_history(self):
        a, b, c = self.make("A"), self.make("B"), self.make("C")

        self.move(c, "Planning", position=0)

        self.assertEqual(self.column(S.PLANNING), ["C", "A", "B"])
        self.assertEqual(c.status_history.count(), 1)  # only the creation

    def test_moves_work_in_both_directions(self):
        a = self.make("A")
        for target in ("Editing", "Planning", "Production"):
            self.assertEqual(self.move(a, target).status_code, 200)
        self.assertEqual(
            list(a.status_history.order_by("id").values_list("to_status", flat=True)),
            ["Planning", "Editing", "Planning", "Production"],
        )

    def test_publishing_sets_the_time_and_leaving_clears_it(self):
        a = self.make("A")

        published = self.move(a, "Published", position=5)
        self.assertEqual(published.status_code, 200)
        a.refresh_from_db()
        first_time = a.published_at
        self.assertIsNotNone(first_time)

        again = self.move(a, "Published")  # no change, no new history
        a.refresh_from_db()
        self.assertEqual((again.status_code, a.published_at), (200, first_time))
        self.assertEqual(a.status_history.count(), 2)

        self.move(a, "Ready")
        a.refresh_from_db()
        self.assertIsNone(a.published_at)
        self.assertEqual(a.status, S.READY)

    def test_leaving_published_keeps_other_columns_consistent(self):
        a, b = self.make("A"), self.make("B")
        self.move(a, "Ready")
        self.move(b, "Published")

        self.move(b, "Ready", position=0)

        self.assertEqual(self.column(S.READY), ["B", "A"])

    def test_invalid_requests(self):
        a = self.make("A")
        for data in ({}, {"status": "Done"}, {"status": "Ready", "position": -1}, {"status": "Ready", "position": "x"}, {"status": "Ready", "note": "x" * 256}):
            with self.subTest(data=data):
                response = self.client.post(reverse("content-move", args=[a.id]), data, format="json")
                self.assertEqual(response.status_code, 400)
        a.refresh_from_db()
        self.assertEqual(a.status, S.PLANNING)

    def test_other_users_boards_are_not_touched(self):
        mine = self.make("Mine")
        theirs = [self.make(name, user=self.other) for name in ("X", "Y")]
        before = list(Content.objects.filter(user=self.other).values_list("id", "position", "updated_at"))

        self.move(mine, "Planning", position=0)

        after = list(Content.objects.filter(user=self.other).values_list("id", "position", "updated_at"))
        self.assertEqual(before, after)


class ConcurrencyTests(TransactionTestCase):
    def setUp(self):
        self.user = make_user("sara@example.com")
        self.pillar = ContentPillar.objects.create(user=self.user, title="P")

    def run_together(self, jobs):
        barrier = threading.Barrier(len(jobs))
        errors = []

        def runner(job):
            try:
                barrier.wait()
                job()
            except Exception as error:  # reported by the assertion below
                errors.append(error)
            finally:
                connection.close()

        threads = [threading.Thread(target=runner, args=(job,)) for job in jobs]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        self.assertEqual(errors, [])

    def api(self):
        client = APIClient()
        client.force_authenticate(self.user)
        return client

    def test_concurrent_creates_get_distinct_positions(self):
        def create():
            self.api().post(
                reverse("content-list"),
                {"title": "x", "content_type": "Reel", "content_pillar": self.pillar.id},
                format="json",
            )

        self.run_together([create] * 4)

        positions = sorted(Content.objects.values_list("position", flat=True))
        self.assertEqual(positions, [0, 1, 2, 3])

    def test_concurrent_moves_keep_the_column_consistent(self):
        cards = [
            services.create_content(user=self.user, title=str(i), content_type="Reel", content_pillar=self.pillar)
            for i in range(4)
        ]

        def mover(card):
            return lambda: self.api().post(
                reverse("content-move", args=[card.id]),
                {"status": "Scripting", "position": 0},
                format="json",
            )

        self.run_together([mover(card) for card in cards])

        rows = Content.objects.filter(status=S.SCRIPTING)
        self.assertEqual(sorted(rows.values_list("position", flat=True)), [0, 1, 2, 3])
        self.assertEqual(rows.count(), 4)


class BoardTests(BaseTestCase):
    def test_columns_order_and_published_window(self):
        a, b, c = self.make("A"), self.make("B"), self.make("C")
        self.move(c, "Planning", position=0)
        recent_old, recent_new, ancient = self.make("R1"), self.make("R2"), self.make("Old")
        for card in (recent_old, recent_new, ancient):
            self.move(card, "Published")
        now = timezone.now()
        Content.objects.filter(id=recent_old.id).update(published_at=now - timedelta(days=2))
        Content.objects.filter(id=recent_new.id).update(published_at=now - timedelta(days=1))
        Content.objects.filter(id=ancient.id).update(published_at=now - timedelta(days=31))
        self.make("Mine-deleted").soft_delete()
        self.make("Theirs", user=self.other)

        response = self.client.get(reverse("content-board"))

        titles = {column["status"]: [c["title"] for c in column["contents"]] for column in response.data["columns"]}
        self.assertEqual(
            [column["status"] for column in response.data["columns"]],
            ["Planning", "Scripting", "Production", "Editing", "Ready", "Published"],
        )
        self.assertEqual(titles["Planning"], ["C", "A", "B"])
        self.assertEqual(titles["Published"], ["R2", "R1"])
        self.assertEqual(response.data["published_window_days"], 30)

    def test_board_uses_one_query(self):
        for number in range(8):
            card = self.make(str(number), content_pillar=ContentPillar.objects.create(user=self.user, title=str(number)))
            self.move(card, S.values[number % 6])

        with self.assertNumQueries(1):
            self.assertEqual(self.client.get(reverse("content-board")).status_code, 200)


class HistoryTests(BaseTestCase):
    def test_history_is_newest_first(self):
        a = self.make()
        self.move(a, "Scripting", note="go")
        self.move(a, "Ready")

        response = self.client.get(reverse("content-history", args=[a.id]))

        self.assertEqual([e["to_status"] for e in response.data], ["Ready", "Scripting", "Planning"])
        self.assertEqual(response.data[1]["note"], "go")
        self.assertEqual(response.data[2]["from_status"], None)
        self.assertEqual(response.data[0]["changed_by"], self.user.id)


class MediaTests(BaseTestCase):
    def setUp(self):
        super().setUp()
        self.content = self.make()
        self.url = reverse("content-media", args=[self.content.id])

    def test_create_list_update_delete(self):
        created = self.client.post(
            self.url, {"url": "https://drive.example.com/f?id=1", "name": "Cut", "media_type": "video", "order": 2}, format="json"
        )
        first = self.client.post(self.url, {"url": "http://example.com/a.png", "order": 1}, format="json")
        self.assertEqual((created.status_code, first.status_code), (201, 201))

        listing = self.client.get(self.url).data
        self.assertEqual([m["url"] for m in listing], ["http://example.com/a.png", "https://drive.example.com/f?id=1"])

        detail = reverse("media-detail", args=[created.data["id"]])
        self.assertEqual(self.client.patch(detail, {"name": "Final"}, format="json").data["name"], "Final")
        self.assertEqual(self.client.delete(detail).status_code, 204)
        self.assertEqual(len(self.client.get(self.url).data), 1)

    def test_only_http_links_are_accepted(self):
        bad = ["javascript:alert(1)", "data:text/html;base64,AAAA", "ftp://example.com/a", "file:///etc/passwd", "example.com", "", "https://" + "a" * 2000]
        for value in bad:
            with self.subTest(value=value[:30]):
                self.assertEqual(self.client.post(self.url, {"url": value}, format="json").status_code, 400)
        detail = reverse("media-detail", args=[MediaLink.objects.create(content=self.content, url="https://a.io").id])
        self.assertEqual(self.client.patch(detail, {"url": "javascript:alert(1)"}, format="json").status_code, 400)

    def test_media_of_a_deleted_content_is_not_found(self):
        media = MediaLink.objects.create(content=self.content, url="https://a.io")
        self.content.soft_delete()

        self.assertEqual(self.client.get(reverse("media-detail", args=[media.id])).status_code, 404)
        self.assertEqual(self.client.get(self.url).status_code, 404)

    def test_media_list_has_no_n_plus_one(self):
        for number in range(5):
            MediaLink.objects.create(content=self.content, url=f"https://a.io/{number}")

        with self.assertNumQueries(2):  # content + media
            self.client.get(self.url)


class ConvertTests(BaseTestCase):
    def setUp(self):
        super().setUp()
        self.idea = Idea.objects.create(
            user=self.user, title="Coffee", description="Three ways", content_type="Reel", content_pillar=self.pillar
        )

    def convert(self, idea=None, **data):
        return self.client.post(reverse("idea-convert", args=[(idea or self.idea).id]), data, format="json")

    def test_copies_the_idea_and_records_history(self):
        response = self.convert()

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["idea"], self.idea.id)
        self.assertEqual(
            (response.data["title"], response.data["description"], response.data["content_type"], response.data["content_pillar"], response.data["status"]),
            ("Coffee", "Three ways", "Reel", self.pillar.id, "Planning"),
        )
        self.assertEqual(ContentStatusHistory.objects.filter(content_id=response.data["id"]).count(), 1)

    def test_one_idea_can_become_several_contents_with_overrides(self):
        first = self.convert()
        second = self.convert(content_type="Carousel", title="Coffee carousel")

        self.assertEqual((first.status_code, second.status_code), (201, 201))
        self.assertEqual(second.data["content_type"], "Carousel")
        self.assertEqual(Content.objects.filter(idea=self.idea).count(), 2)
        self.assertEqual(second.data["position"], 1)

    def test_missing_type_or_pillar_must_be_supplied(self):
        bare = Idea.objects.create(user=self.user, title="Bare")

        empty = self.convert(bare)
        full = self.convert(bare, content_type="Post", content_pillar=self.pillar.id)

        self.assertEqual(empty.status_code, 400)
        self.assertEqual(set(empty.data), {"content_type", "content_pillar"})
        self.assertEqual(full.status_code, 201)

    def test_deleted_pillar_must_be_replaced(self):
        self.pillar.soft_delete()
        other = ContentPillar.objects.create(user=self.user, title="New")

        self.assertEqual(self.convert().status_code, 400)
        self.assertEqual(self.convert(content_pillar=self.pillar.id).status_code, 400)
        self.assertEqual(self.convert(content_pillar=other.id).status_code, 201)

    def test_other_users_pillar_and_deleted_idea_are_rejected(self):
        self.assertEqual(self.convert(content_pillar=self.other_pillar.id).status_code, 400)
        self.idea.soft_delete()
        self.assertEqual(self.convert().status_code, 404)
        self.assertEqual(Content.objects.count(), 0)

    def test_deleting_the_idea_keeps_the_content(self):
        content_id = self.convert().data["id"]

        self.client.delete(reverse("idea-detail", args=[self.idea.id]))

        self.assertEqual(self.client.get(reverse("content-detail", args=[content_id])).data["idea"], self.idea.id)


class AdminTests(BaseTestCase):
    def test_pages_render_and_board_fields_are_read_only(self):
        admin = User.objects.create_superuser(email="admin@example.com", password="a-Str0ng-test-pass", full_name="A")
        content = self.make()
        MediaLink.objects.create(content=content, url="https://a.io")
        self.client.force_login(admin)

        self.assertEqual(self.client.get(reverse("admin:contents_content_changelist")).status_code, 200)
        page = self.client.get(reverse("admin:contents_content_change", args=[content.id]))
        self.assertEqual(page.status_code, 200)
        self.assertNotContains(page, 'name="status"')
        self.assertEqual(self.client.get(reverse("admin:contents_content_add")).status_code, 403)

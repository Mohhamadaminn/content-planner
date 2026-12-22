from datetime import datetime, timezone as tz

from django.urls import reverse

from contents.models import MediaLink

from .test_contents import BaseTestCase


class BoardMediaCountTests(BaseTestCase):
    def cards(self):
        response = self.client.get(reverse("content-board"))
        return {
            card["title"]: card
            for column in response.data["columns"]
            for card in column["contents"]
        }

    def test_cards_report_how_many_media_links_they_have(self):
        with_media, _ = self.make("With"), self.make("Without")
        MediaLink.objects.create(content=with_media, url="https://a.io/1")
        MediaLink.objects.create(content=with_media, url="https://a.io/2")

        cards = self.cards()

        self.assertEqual(cards["With"]["media_count"], 2)
        self.assertEqual(cards["Without"]["media_count"], 0)

    def test_board_still_uses_one_query_with_media(self):
        for number in range(5):
            card = self.make(str(number))
            MediaLink.objects.create(content=card, url=f"https://a.io/{number}")

        with self.assertNumQueries(1):
            self.assertEqual(self.client.get(reverse("content-board")).status_code, 200)

    def test_calendar_items_do_not_get_the_board_only_field(self):
        self.make("Planned", publish_at=datetime(2026, 12, 22, 10, 0, tzinfo=tz.utc))

        response = self.client.get(
            reverse("content-calendar"),
            {"from": "2026-12-22T00:00:00Z", "to": "2026-12-23T00:00:00Z"},
        )

        self.assertEqual(len(response.data), 1)
        self.assertNotIn("media_count", response.data[0])

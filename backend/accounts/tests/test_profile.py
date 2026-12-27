from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase


class ProfileUpdateTests(APITestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            email="user@example.com", password="a-Strong-pass-123", full_name="User"
        )
        self.url = reverse("accounts:me")

    def test_updates_allowed_fields_only(self):
        self.client.force_authenticate(self.user)
        response = self.client.patch(
            self.url,
            {"full_name": "New", "avatar": "male-2", "email": "x@example.com", "is_staff": True},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertEqual((self.user.full_name, self.user.avatar), ("New", "male-2"))
        self.assertEqual(self.user.email, "user@example.com")
        self.assertFalse(self.user.is_staff)

    def test_rejects_invalid_values(self):
        self.client.force_authenticate(self.user)
        response = self.client.patch(self.url, {"full_name": " ", "avatar": "sun"}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_requires_authentication(self):
        response = self.client.patch(self.url, {"full_name": "New"}, format="json")
        self.assertEqual(response.status_code, 401)

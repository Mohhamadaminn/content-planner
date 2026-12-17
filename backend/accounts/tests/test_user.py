from django.contrib.auth import authenticate, get_user_model
from django.db import IntegrityError, transaction
from django.test import TestCase
from django.urls import reverse

User = get_user_model()

PASSWORD = "a-Str0ng-test-pass"


def make_user(email="sara@example.com", **extra):
    extra.setdefault("full_name", "Sara")
    return User.objects.create_user(email=email, password=PASSWORD, **extra)


class UserModelTests(TestCase):
    def test_create_user_normalizes_email_and_hashes_password(self):
        user = make_user("  Sara@Example.COM ")

        self.assertEqual(user.email, "sara@example.com")
        self.assertNotEqual(user.password, PASSWORD)
        self.assertTrue(user.check_password(PASSWORD))
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)

    def test_create_superuser(self):
        user = User.objects.create_superuser(
            email="admin@example.com", password=PASSWORD, full_name="Admin"
        )

        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_superuser)

    def test_superuser_flags_cannot_be_disabled(self):
        for flag in ("is_staff", "is_superuser"):
            with self.subTest(flag=flag), self.assertRaises(ValueError):
                User.objects.create_superuser(
                    email="admin@example.com", password=PASSWORD, **{flag: False}
                )

    def test_empty_email_is_rejected(self):
        for email in ("", "   ", None):
            with self.subTest(email=email), self.assertRaises(ValueError):
                make_user(email)

    def test_duplicate_email_with_different_case_is_rejected(self):
        make_user("sara@example.com")

        with self.assertRaises(IntegrityError), transaction.atomic():
            make_user("SARA@example.com")

    def test_database_constraint_holds_when_save_is_bypassed(self):
        make_user("sara@example.com")

        with self.assertRaises(IntegrityError), transaction.atomic():
            User.objects.bulk_create([User(email="SARA@example.com", full_name="x")])

    def test_authentication_is_case_insensitive(self):
        user = make_user("sara@example.com")

        self.assertEqual(authenticate(email="SARA@Example.com", password=PASSWORD), user)
        self.assertIsNone(authenticate(email="sara@example.com", password="wrong"))


class UserAdminTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            email="admin@example.com", password=PASSWORD, full_name="Admin"
        )
        self.client.force_login(self.admin)

    def test_pages_render(self):
        urls = [
            reverse("admin:accounts_user_changelist") + "?q=admin",
            reverse("admin:accounts_user_add"),
            reverse("admin:accounts_user_change", args=[self.admin.pk]),
        ]
        for url in urls:
            with self.subTest(url=url):
                self.assertEqual(self.client.get(url).status_code, 200)

    def test_add_user(self):
        response = self.client.post(
            reverse("admin:accounts_user_add"),
            {
                "email": "New@Example.com",
                "full_name": "New",
                "usable_password": "true",
                "password1": PASSWORD,
                "password2": PASSWORD,
            },
        )

        self.assertEqual(response.status_code, 302)
        self.assertTrue(User.objects.get(email="new@example.com").check_password(PASSWORD))

    def test_add_duplicate_email_shows_form_error(self):
        response = self.client.post(
            reverse("admin:accounts_user_add"),
            {
                "email": "ADMIN@example.com",
                "full_name": "Copy",
                "usable_password": "true",
                "password1": PASSWORD,
                "password2": PASSWORD,
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(User.objects.count(), 1)

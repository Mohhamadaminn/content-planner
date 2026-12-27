import threading

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import connection
from django.test import TransactionTestCase, override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

User = get_user_model()

PASSWORD = "a-Str0ng-test-pass"
COOKIE = settings.REFRESH_COOKIE_NAME


def url(name):
    return reverse(f"accounts:{name}")


class AuthTestMixin:
    def setUp(self):
        cache.clear()  # throttle counters live in the cache
        self.user = User.objects.create_user(
            email="sara@example.com", password=PASSWORD, full_name="Sara"
        )

    def post(self, name, data=None, client=None):
        return (client or self.client).post(url(name), data or {}, format="json")

    def login(self, email="sara@example.com", password=PASSWORD):
        return self.post("login", {"email": email, "password": password})


class RegisterTests(AuthTestMixin, APITestCase):
    def register(self, **overrides):
        data = {"email": "New@Example.com", "password": PASSWORD, "full_name": "New"}
        return self.post("register", {**data, **overrides})

    def test_register_creates_user_without_exposing_password(self):
        response = self.register()

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["email"], "new@example.com")
        self.assertNotIn("password", response.data)
        self.assertTrue(User.objects.get(email="new@example.com").check_password(PASSWORD))

    def test_privileged_fields_are_ignored(self):
        self.register(
            is_staff=True,
            is_superuser=True,
            home_view="calendar",
            avatar="female-3",
            onboarding_completed=True,
        )

        user = User.objects.get(email="new@example.com")
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)
        self.assertEqual(user.home_view, "dashboard")
        self.assertEqual(user.avatar, "female-1")
        self.assertFalse(user.onboarding_completed)

    def test_duplicate_email_is_rejected_case_insensitively(self):
        response = self.register(email="SARA@example.com")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)

    def test_weak_password_is_rejected(self):
        response = self.register(password="12345678")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data)

    def test_password_whitespace_is_kept(self):
        password = f"  {PASSWORD}  "
        self.register(password=password)

        response = self.login("new@example.com", password)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_register_is_throttled(self):
        for _ in range(5):
            self.register()

        self.assertEqual(self.register().status_code, status.HTTP_429_TOO_MANY_REQUESTS)

    def test_registered_user_starts_onboarding_with_safe_defaults(self):
        response = self.register()

        user = User.objects.get(email="new@example.com")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(user.home_view, "dashboard")
        self.assertEqual(user.avatar, "female-1")
        self.assertFalse(user.onboarding_completed)


class LoginTests(AuthTestMixin, APITestCase):
    @override_settings(REFRESH_COOKIE_SECURE=True)  # off when DEBUG is on
    def test_login_returns_access_and_sets_secure_cookie(self):
        response = self.login("SARA@example.com")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(set(response.data), {"access"})
        cookie = response.cookies[COOKIE]
        self.assertTrue(cookie["httponly"])
        self.assertTrue(cookie["secure"])
        self.assertEqual(cookie["samesite"], "Strict")
        self.assertEqual(cookie["path"], "/api/v1/auth/")

    def test_wrong_password_and_unknown_email_look_the_same(self):
        wrong = self.login(password="wrong")
        unknown = self.login(email="nobody@example.com")

        self.assertEqual(wrong.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(unknown.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(wrong.data, unknown.data)

    def test_inactive_user_cannot_login(self):
        User.objects.update(is_active=False)

        self.assertEqual(self.login().status_code, status.HTTP_401_UNAUTHORIZED)

    def test_form_encoded_request_is_rejected(self):
        response = self.client.post(
            url("login"), {"email": "sara@example.com", "password": PASSWORD}
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertNotIn(COOKIE, response.cookies)

    def test_login_is_throttled_even_with_spoofed_forwarded_header(self):
        def attempt(i):
            return self.client.post(
                url("login"),
                {"email": "sara@example.com", "password": "wrong"},
                format="json",
                HTTP_X_FORWARDED_FOR=f"10.0.0.{i}",
            )

        for i in range(5):
            attempt(i)

        self.assertEqual(attempt(9).status_code, status.HTTP_429_TOO_MANY_REQUESTS)


class MeTests(AuthTestMixin, APITestCase):
    def test_me_requires_access_token(self):
        response = self.client.get(url("me"))

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_returns_current_user(self):
        access = self.login().data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

        response = self.client.get(url("me"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["email"], "sara@example.com")
        self.assertNotIn("password", response.data)

    def test_onboarding_requires_authentication_and_valid_preferences(self):
        anonymous = self.client.patch(
            url("onboarding"),
            {"home_view": "board", "avatar": "male-1"},
            format="json",
        )
        self.assertEqual(anonymous.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(self.user)
        invalid = self.client.patch(
            url("onboarding"),
            {"home_view": "https://example.com", "avatar": "unknown"},
            format="json",
        )
        self.assertEqual(invalid.status_code, status.HTTP_400_BAD_REQUEST)
        self.user.refresh_from_db()
        self.assertEqual(self.user.home_view, "dashboard")
        self.assertEqual(self.user.avatar, "female-1")

    def test_onboarding_updates_only_authenticated_preferences(self):
        self.client.force_authenticate(self.user)

        response = self.client.patch(
            url("onboarding"),
            {
                "home_view": "calendar",
                "avatar": "male-3",
                "is_staff": True,
                "onboarding_completed": False,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["home_view"], "calendar")
        self.assertEqual(response.data["avatar"], "male-3")
        self.assertTrue(response.data["onboarding_completed"])
        self.user.refresh_from_db()
        self.assertFalse(self.user.is_staff)
        self.assertTrue(self.user.onboarding_completed)


class RefreshAndLogoutTests(AuthTestMixin, APITestCase):
    def use_cookie(self, value):
        self.client.cookies[COOKIE] = value

    def test_refresh_rotates_token_and_rejects_the_old_one(self):
        old = self.login().cookies[COOKIE].value

        response = self.post("refresh")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertNotEqual(response.cookies[COOKIE].value, old)
        self.use_cookie(old)
        self.assertEqual(self.post("refresh").status_code, status.HTTP_401_UNAUTHORIZED)

    def test_refresh_without_or_with_invalid_cookie(self):
        self.assertEqual(self.post("refresh").status_code, status.HTTP_401_UNAUTHORIZED)
        self.use_cookie("not-a-token")
        self.assertEqual(self.post("refresh").status_code, status.HTTP_401_UNAUTHORIZED)

    def test_refresh_requires_json_content_type(self):
        self.login()

        response = self.client.post(url("refresh"))

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_refresh_fails_for_inactive_or_deleted_user(self):
        self.login()
        User.objects.update(is_active=False)
        self.assertEqual(self.post("refresh").status_code, status.HTTP_401_UNAUTHORIZED)

        self.user.delete()
        self.assertEqual(self.post("refresh").status_code, status.HTTP_401_UNAUTHORIZED)

    def test_logout_revokes_refresh_token(self):
        token = self.login().cookies[COOKIE].value

        response = self.post("logout")

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(response.cookies[COOKIE].value, "")
        self.use_cookie(token)
        self.assertEqual(self.post("refresh").status_code, status.HTTP_401_UNAUTHORIZED)

    def test_logout_without_session_succeeds(self):
        self.assertEqual(self.post("logout").status_code, status.HTTP_204_NO_CONTENT)


class ConcurrentRefreshTests(AuthTestMixin, TransactionTestCase):
    client_class = APIClient

    def test_same_token_can_be_rotated_only_once(self):
        token = self.login().cookies[COOKIE].value
        barrier = threading.Barrier(2)
        codes = []

        def refresh():
            client = APIClient()
            client.cookies[COOKIE] = token
            barrier.wait()
            try:
                codes.append(self.post("refresh", client=client).status_code)
            finally:
                connection.close()

        threads = [threading.Thread(target=refresh) for _ in range(2)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()

        self.assertEqual(sorted(codes), [200, 401])

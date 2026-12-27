from django.conf import settings
from django.core.exceptions import ObjectDoesNotExist
from django.db import transaction
from rest_framework import status
from rest_framework.generics import CreateAPIView, GenericAPIView, RetrieveAPIView
from rest_framework.parsers import JSONParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken

from .cookies import delete_refresh_cookie, set_refresh_cookie
from .permissions import IsJSONRequest
from .serializers import (
    LoginSerializer,
    OnboardingSerializer,
    ProfileSerializer,
    RegisterSerializer,
    UserSerializer,
)


class PublicAuthMixin:
    """Endpoints that must work without an access token."""

    authentication_classes = []
    permission_classes = [AllowAny, IsJSONRequest]
    parser_classes = [JSONParser]

    def get_authenticate_header(self, request):
        # Keeps authentication failures as 401 instead of 403.
        return 'Bearer realm="api"'


class RegisterView(PublicAuthMixin, CreateAPIView):
    serializer_class = RegisterSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "register"


class LoginView(PublicAuthMixin, APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        tokens = serializer.validated_data
        response = Response({"access": tokens["access"]})
        set_refresh_cookie(response, tokens["refresh"])
        return response


class RefreshView(PublicAuthMixin, APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "refresh"

    # The cookie is deliberately kept on failure: when two tabs refresh at the
    # same time, the losing request must not delete the winner's new cookie.
    def post(self, request):
        raw_token = request.COOKIES.get(settings.REFRESH_COOKIE_NAME)
        if not raw_token:
            raise InvalidToken("Refresh token cookie is missing.")

        try:
            jti = RefreshToken(raw_token)[api_settings.JTI_CLAIM]
            with transaction.atomic():
                # Lock the token so that it can be rotated only once.
                OutstandingToken.objects.select_for_update().filter(jti=jti).first()
                serializer = TokenRefreshSerializer(data={"refresh": raw_token})
                serializer.is_valid(raise_exception=True)
        except TokenError as error:
            raise InvalidToken(error.args[0])
        except ObjectDoesNotExist:
            raise InvalidToken("User no longer exists.")

        tokens = serializer.validated_data
        response = Response({"access": tokens["access"]})
        set_refresh_cookie(response, tokens["refresh"])
        return response


class LogoutView(PublicAuthMixin, APIView):
    def post(self, request):
        raw_token = request.COOKIES.get(settings.REFRESH_COOKIE_NAME)
        if raw_token:
            try:
                RefreshToken(raw_token).blacklist()
            except TokenError:
                pass  # already expired or revoked
        response = Response(status=status.HTTP_204_NO_CONTENT)
        delete_refresh_cookie(response)
        return response


class MeView(RetrieveAPIView):
    serializer_class = UserSerializer
    parser_classes = [JSONParser]

    def get_object(self):
        return self.request.user

    def patch(self, request):
        serializer = ProfileSerializer(instance=request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data)


class OnboardingView(GenericAPIView):
    serializer_class = OnboardingSerializer
    permission_classes = [IsAuthenticated]

    def patch(self, request):
        serializer = self.get_serializer(instance=request.user, data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save(onboarding_completed=True)
        return Response(UserSerializer(user).data)

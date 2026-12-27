from django.contrib.auth import get_user_model, password_validation
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

User = get_user_model()

PASSWORD_MAX_LENGTH = 128  # avoids expensive hashing of huge inputs
EMAIL_TAKEN_MESSAGE = "A user with this email already exists."


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "full_name",
            "instagram_username",
            "home_view",
            "avatar",
            "onboarding_completed",
        )
        read_only_fields = fields


class OnboardingSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("home_view", "avatar")


class ProfileSerializer(serializers.ModelSerializer):
    """The only fields users may change themselves; email and password are not among them."""

    class Meta:
        model = User
        fields = ("full_name", "instagram_username", "home_view", "avatar")

    def update(self, instance, validated_data):
        for name, value in validated_data.items():
            setattr(instance, name, value)
        # Writing only the sent columns keeps concurrent edits of other fields.
        if validated_data:
            instance.save(update_fields=[*validated_data, "updated_at"])
        return instance


class RegisterSerializer(serializers.ModelSerializer):
    # Declared explicitly: the default unique validator is case-sensitive.
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(
        write_only=True, max_length=PASSWORD_MAX_LENGTH, trim_whitespace=False
    )

    class Meta:
        model = User
        fields = ("id", "email", "password", "full_name", "instagram_username")

    def validate_email(self, value):
        email = User.objects.normalize_email(value)
        if User.objects.filter(email=email).exists():
            raise serializers.ValidationError(EMAIL_TAKEN_MESSAGE)
        return email

    def validate(self, attrs):
        candidate = User(**{k: v for k, v in attrs.items() if k != "password"})
        try:
            password_validation.validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"password": list(error.messages)})
        return attrs

    def create(self, validated_data):
        try:
            with transaction.atomic():
                return User.objects.create_user(
                    **validated_data, onboarding_completed=False
                )
        except IntegrityError:
            # Another request registered the same email after validation.
            raise serializers.ValidationError({"email": [EMAIL_TAKEN_MESSAGE]})


class LoginSerializer(TokenObtainPairSerializer):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Must match registration, which keeps surrounding whitespace.
        password = serializers.CharField(
            write_only=True, max_length=PASSWORD_MAX_LENGTH, trim_whitespace=False
        )
        self.fields["password"] = password

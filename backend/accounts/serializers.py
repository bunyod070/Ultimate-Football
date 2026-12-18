from django.contrib.auth import get_user_model
from django.db import IntegrityError
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import Transaction

User = get_user_model()


class RegisterSerializer(serializers.Serializer):
    username = serializers.RegexField(r"^[A-Za-z0-9_]{3,32}$", error_messages={
        "invalid": "Username: 3-32 characters, letters, digits and underscore only."})
    password = serializers.CharField(write_only=True, max_length=128)

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("This username is taken.")
        return value

    def validate(self, attrs):
        validate_password(attrs["password"], user=User(username=attrs["username"]))
        return attrs

    def create(self, data):
        try:
            return User.objects.create_user(username=data["username"], password=data["password"])
        except IntegrityError:  # e.g. double click: two requests with the same name
            raise serializers.ValidationError({"username": ["This username is taken."]})


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(max_length=128)


class TransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = ["id", "currency", "amount", "balance_after", "reason", "created_at"]

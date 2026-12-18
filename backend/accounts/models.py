from django.conf import settings
from django.db import models


class UserProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile")
    display_name = models.CharField(max_length=32, blank=True)
    level = models.PositiveIntegerField(default=1)
    starter_gift_claimed = models.BooleanField(default=False)  # used in Phase 3 (one-time gift)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Profile<{self.user.username}>"


class Wallet(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="wallet")
    # PositiveBigIntegerField -> DB-level CHECK (>= 0): balance can never go negative.
    coins = models.PositiveBigIntegerField(default=0)
    diamonds = models.PositiveBigIntegerField(default=0)

    def __str__(self):
        return f"Wallet<{self.user.username}: {self.coins}c/{self.diamonds}d>"


class Transaction(models.Model):
    COINS, DIAMONDS = "coins", "diamonds"
    CURRENCIES = [(COINS, "Coins"), (DIAMONDS, "Diamonds")]

    wallet = models.ForeignKey(Wallet, on_delete=models.CASCADE, related_name="transactions")
    currency = models.CharField(max_length=10, choices=CURRENCIES)
    amount = models.BigIntegerField()  # signed: + credit, - debit
    balance_after = models.PositiveBigIntegerField()
    reason = models.CharField(max_length=64)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-id"]

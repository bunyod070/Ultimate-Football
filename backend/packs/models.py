from django.conf import settings
from django.db import models

from accounts.models import Transaction
from players.models import PlayerCard, PlayerInventory


class Pack(models.Model):
    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=40)
    price_coins = models.PositiveBigIntegerField()
    price_diamonds = models.PositiveIntegerField()
    active = models.BooleanField(default=True)

    def __str__(self): return self.name


class PackOpening(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="pack_openings")
    pack = models.ForeignKey(Pack, on_delete=models.PROTECT)
    tier = models.CharField(max_length=1)  # A / B / C
    card = models.ForeignKey(PlayerCard, on_delete=models.PROTECT)
    inventory = models.ForeignKey(PlayerInventory, null=True, on_delete=models.SET_NULL)
    currency = models.CharField(max_length=10)
    price = models.PositiveBigIntegerField()
    transaction = models.ForeignKey(Transaction, null=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

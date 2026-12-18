from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from . import logic


class Nation(models.Model):
    name = models.CharField(max_length=60, unique=True)
    code = models.CharField(max_length=3)

    def __str__(self): return self.name


class League(models.Model):
    name = models.CharField(max_length=80, unique=True)
    nation = models.ForeignKey(Nation, null=True, blank=True, on_delete=models.SET_NULL)

    def __str__(self): return self.name


class Club(models.Model):
    name = models.CharField(max_length=80, unique=True)
    league = models.ForeignKey(League, on_delete=models.PROTECT, related_name="clubs")

    def __str__(self): return self.name


class Player(models.Model):
    name = models.CharField(max_length=80, db_index=True)
    nation = models.ForeignKey(Nation, on_delete=models.PROTECT)
    club = models.ForeignKey(Club, on_delete=models.PROTECT, related_name="players")
    position = models.CharField(max_length=3, choices=[(p, p) for p in logic.POSITIONS], db_index=True)
    age = models.PositiveSmallIntegerField(default=25)

    def __str__(self): return f"{self.name} ({self.position})"


class PlayerAttribute(models.Model):
    player = models.OneToOneField(Player, on_delete=models.CASCADE, related_name="attribute")
    values = models.JSONField()  # 39 attributes, see players.logic.ATTR_KEYS


class PlayerCard(models.Model):
    """A purchasable card design of a player."""
    player = models.ForeignKey(Player, on_delete=models.CASCADE, related_name="cards")
    card_type = models.CharField(max_length=20, choices=[(t, t) for t in logic.CARD_TYPES], db_index=True)
    ovr = models.PositiveSmallIntegerField(db_index=True)
    price_coins = models.PositiveBigIntegerField()
    price_diamonds = models.PositiveIntegerField()

    class Meta:
        unique_together = [("player", "card_type")]

    def __str__(self): return f"{self.player.name} {self.ovr} {self.card_type}"


class PlayerInventory(models.Model):
    """One OWNED card. Duplicates are separate rows."""
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="inventory")
    card = models.ForeignKey(PlayerCard, on_delete=models.PROTECT)
    level = models.PositiveSmallIntegerField(default=1, validators=[MinValueValidator(1), MaxValueValidator(logic.MAX_LEVEL)])
    source = models.CharField(max_length=20, default="market")
    acquired_at = models.DateTimeField(auto_now_add=True)

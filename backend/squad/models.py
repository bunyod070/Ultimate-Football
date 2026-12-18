from django.conf import settings
from django.db import models

from players.models import PlayerInventory

LEVELS = [(0, "Low"), (1, "Normal"), (2, "High")]


class Squad(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="squad")
    formation = models.CharField(max_length=30, default="4-4-2")


class SquadPlayer(models.Model):
    """slot 0-10 = starting XI (order = formation slots), 11-17 = 7 substitutes."""
    squad = models.ForeignKey(Squad, on_delete=models.CASCADE, related_name="players")
    slot = models.PositiveSmallIntegerField()
    inventory = models.ForeignKey(PlayerInventory, on_delete=models.CASCADE)

    class Meta:
        unique_together = [("squad", "slot"), ("squad", "inventory")]


class Tactic(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="tactic")
    defensive_style = models.PositiveSmallIntegerField(default=1, choices=LEVELS)
    offensive_style = models.PositiveSmallIntegerField(default=1, choices=LEVELS)
    pressing = models.PositiveSmallIntegerField(default=1, choices=LEVELS)   # used by the match
    width = models.PositiveSmallIntegerField(default=1, choices=LEVELS)      # used by the match
    depth = models.PositiveSmallIntegerField(default=1, choices=LEVELS)      # used by the match
    build_up = models.PositiveSmallIntegerField(default=1, choices=LEVELS)
    chance_creation = models.PositiveSmallIntegerField(default=1, choices=LEVELS)
    players_in_box = models.PositiveSmallIntegerField(default=1, choices=LEVELS)
    passing_style = models.PositiveSmallIntegerField(default=1, choices=LEVELS)

TACTIC_FIELDS = ["defensive_style", "offensive_style", "pressing", "width", "depth", "build_up", "chance_creation", "players_in_box", "passing_style"]

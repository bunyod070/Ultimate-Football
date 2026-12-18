import random

from django.core.management.base import BaseCommand
from django.db import transaction

from packs.models import Pack
from players import catalog, logic
from players.models import Club, League, Nation, Player, PlayerAttribute, PlayerCard
from upgrades.models import TrainingItem


def ensure_shop():
    for name, tier, price in [("Basic Training", 1, 150), ("Advanced Training", 2, 400), ("Elite Training", 3, 1000)]:
        TrainingItem.objects.get_or_create(name=name, defaults={"tier": tier, "price_coins": price})
    Pack.objects.get_or_create(code="ULTIMATE", defaults={"name": "Ultimate Pack", "price_coins": 800, "price_diamonds": 10})


class Command(BaseCommand):
    help = "Create the starter catalog (ORIGINAL fictional players/clubs), training items and the pack. Safe to re-run."

    def add_arguments(self, parser):
        parser.add_argument("--seed", type=int, default=27)

    @transaction.atomic
    def handle(self, *args, **opts):
        ensure_shop()
        if Player.objects.exists():
            self.stdout.write("Players already exist - nothing to do.")
            return
        data = catalog.generate(opts["seed"])
        nations = {n: Nation.objects.create(name=n, code=c) for n, c in data["nations"]}
        leagues = {n: League.objects.create(name=n, nation=nations.get(nat)) for n, nat in data["leagues"]}
        clubs = {n: Club.objects.create(name=n, league=leagues[lg]) for n, lg in data["clubs"]}
        rows = data["players"]
        objs = [Player(name=r["name"], nation=nations[r["nation"]], club=clubs[r["club"]], position=r["position"], age=r["age"]) for r in rows]
        Player.objects.bulk_create(objs)
        if objs[0].pk is None:  # DB did not return primary keys: table was empty, so creation order == id order
            objs = list(Player.objects.order_by("id"))
        PlayerAttribute.objects.bulk_create([PlayerAttribute(player=o, values=r["attrs"]) for o, r in zip(objs, rows)])
        cards = []
        for o, r in zip(objs, rows):
            coins, diamonds = logic.price_for(r["ovr"], r["card_type"])
            cards.append(PlayerCard(player=o, card_type=r["card_type"], ovr=r["ovr"], price_coins=coins, price_diamonds=diamonds))
        PlayerCard.objects.bulk_create(cards)
        self.stdout.write(self.style.SUCCESS(f"Created {len(objs)} players, {len(clubs)} clubs, {len(leagues)} leagues."))

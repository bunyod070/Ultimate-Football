import json
import random

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from players import logic
from players.models import Club, League, Nation, Player, PlayerAttribute, PlayerCard


class Command(BaseCommand):
    help = ("Import/update players from a JSON file: a list of objects with name, nation, club, league, position, ovr (85-124), "
            "card_type (optional) and attrs (optional dict of the 39 attributes; generated if missing). "
            "Only import data you have the rights to use.")

    def add_arguments(self, parser):
        parser.add_argument("path")

    @transaction.atomic
    def handle(self, *args, **opts):
        try:
            with open(opts["path"], encoding="utf-8") as f:
                rows = json.load(f)
        except (OSError, ValueError) as e:
            raise CommandError(str(e))
        rng, n = random.Random(1), 0
        for r in rows:
            if r["position"] not in logic.POSITIONS or not 85 <= int(r["ovr"]) <= 124:
                raise CommandError(f"Bad position/ovr for {r.get('name')}")
            nation, _ = Nation.objects.get_or_create(name=r["nation"], defaults={"code": r["nation"][:3].upper()})
            league, _ = League.objects.get_or_create(name=r["league"])
            club, _ = Club.objects.get_or_create(name=r["club"], defaults={"league": league})
            p, _ = Player.objects.update_or_create(name=r["name"], club=club, defaults={"nation": nation, "position": r["position"], "age": r.get("age", 25)})
            attrs = r.get("attrs") or logic.gen_attrs(rng, int(r["ovr"]), r["position"])
            missing = [k for k in logic.ATTR_KEYS if k not in attrs]
            if missing:
                raise CommandError(f"{r['name']}: missing attributes {missing[:3]}...")
            PlayerAttribute.objects.update_or_create(player=p, defaults={"values": attrs})
            ctype = r.get("card_type", "Base")
            coins, diamonds = logic.price_for(int(r["ovr"]), ctype)
            PlayerCard.objects.update_or_create(player=p, card_type=ctype, defaults={"ovr": int(r["ovr"]), "price_coins": coins, "price_diamonds": diamonds})
            n += 1
        self.stdout.write(self.style.SUCCESS(f"Imported {n} players."))

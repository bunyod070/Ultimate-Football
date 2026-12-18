from accounts.models import Wallet

from . import logic
from .models import PlayerInventory

INV_RELATED = ("card__player__nation", "card__player__club__league", "card__player__attribute")
CARD_RELATED = ("player__nation", "player__club__league", "player__attribute")


def card_payload(card, level=1, inv_id=None, with_attrs=False):
    p = card.player
    attrs = logic.level_attrs(p.attribute.values, p.position, level)
    d = {"id": card.id, "inv_id": inv_id, "player_id": p.id, "name": p.name, "position": p.position,
         "card_type": card.card_type, "nation": p.nation.name, "club": p.club.name, "league": p.club.league.name,
         "base_ovr": card.ovr, "ovr": logic.effective_ovr(card.ovr, level), "level": level,
         "face": logic.face_stats(p.position, attrs), "price_coins": card.price_coins, "price_diamonds": card.price_diamonds}
    if with_attrs:
        d["attrs"] = attrs
    return d


def inventory_payload(inv, with_attrs=False):
    return card_payload(inv.card, inv.level, inv.id, with_attrs)


def wallet_payload(user):
    w = Wallet.objects.get(user=user)
    return {"coins": w.coins, "diamonds": w.diamonds}


def grant_card(user, card, source):
    return PlayerInventory.objects.create(user=user, card=card, source=source)

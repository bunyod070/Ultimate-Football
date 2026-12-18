import secrets

from django.db import transaction
from rest_framework.decorators import api_view
from rest_framework.response import Response

from accounts.services import InsufficientFunds, apply_transaction
from players import logic
from players.models import PlayerCard
from players.services import CARD_RELATED, grant_card, inventory_payload, wallet_payload

from .models import Pack, PackOpening


@api_view(["GET"])
def packs(request):
    return Response([{"id": p.id, "name": p.name, "price_coins": p.price_coins, "price_diamonds": p.price_diamonds,
                      "odds": [{"tier": t, "ovr": f"{lo}-{hi}", "chance": logic.PACK_ODDS[t]} for t, (lo, hi) in logic.PACK_TIERS.items()]}
                     for p in Pack.objects.filter(active=True)])


@api_view(["POST"])
def open_pack(request):
    currency = request.data.get("currency", "coins")
    if currency not in ("coins", "diamonds"):
        return Response({"detail": "Bad currency."}, status=400)
    pack = Pack.objects.filter(pk=request.data.get("pack_id"), active=True).first()
    if not pack:
        return Response({"detail": "Pack not found."}, status=404)
    tier = logic.roll_pack_tier()  # server-side, secrets-based
    lo, hi = logic.PACK_TIERS[tier]
    ids = list(PlayerCard.objects.filter(ovr__gte=lo, ovr__lte=hi).values_list("id", flat=True))
    if not ids:
        return Response({"detail": "No cards available for this pack tier."}, status=503)
    card = PlayerCard.objects.select_related(*CARD_RELATED).get(pk=secrets.choice(ids))
    price = pack.price_coins if currency == "coins" else pack.price_diamonds
    try:
        with transaction.atomic():
            tx = apply_transaction(request.user, currency, -price, f"open_pack:{pack.code}")
            inv = grant_card(request.user, card, "pack")
            PackOpening.objects.create(user=request.user, pack=pack, tier=tier, card=card, inventory=inv, currency=currency, price=price, transaction=tx)
    except InsufficientFunds:
        return Response({"detail": f"Not enough {currency}."}, status=400)
    return Response({"tier": tier, "card": inventory_payload(inv), "wallet": wallet_payload(request.user)})

from django.db import transaction
from rest_framework.decorators import api_view
from rest_framework.response import Response

from accounts.services import InsufficientFunds, apply_transaction
from players.models import PlayerCard
from players.services import CARD_RELATED, card_payload, grant_card, inventory_payload, wallet_payload
from upgrades.models import TrainingItem, UserTrainingItem

CATEGORIES = {"goalkeepers": ["GK"], "defenders": ["CB", "LB", "RB"], "midfielders": ["CM", "CAM"], "attackers": ["LW", "RW", "ST"]}
SORTS = {"ovr_desc": "-ovr", "ovr_asc": "ovr", "price_asc": "price_coins", "price_desc": "-price_coins"}


def _int(v, default=None):
    try:
        return int(v)
    except (TypeError, ValueError):
        return default


@api_view(["GET"])
def cards(request):
    g, qs = request.query_params, PlayerCard.objects.select_related(*CARD_RELATED)
    if g.get("q"): qs = qs.filter(player__name__icontains=g["q"][:40])
    if g.get("position"): qs = qs.filter(player__position=g["position"])
    if g.get("card_type"): qs = qs.filter(card_type=g["card_type"])
    if _int(g.get("club")): qs = qs.filter(player__club_id=_int(g["club"]))
    if _int(g.get("league")): qs = qs.filter(player__club__league_id=_int(g["league"]))
    if _int(g.get("nation")): qs = qs.filter(player__nation_id=_int(g["nation"]))
    if _int(g.get("min_ovr")) is not None: qs = qs.filter(ovr__gte=_int(g["min_ovr"]))
    if _int(g.get("max_ovr")) is not None: qs = qs.filter(ovr__lte=_int(g["max_ovr"]))
    if _int(g.get("min_price")) is not None: qs = qs.filter(price_coins__gte=_int(g["min_price"]))
    if _int(g.get("max_price")) is not None: qs = qs.filter(price_coins__lte=_int(g["max_price"]))
    cat = g.get("category")
    if cat in CATEGORIES: qs = qs.filter(player__position__in=CATEGORIES[cat])
    elif cat == "special": qs = qs.exclude(card_type="Base")
    qs = qs.order_by(SORTS.get(g.get("sort"), "-ovr"), "id")
    size = min(48, max(1, _int(g.get("page_size"), 24))); page = max(1, _int(g.get("page"), 1))
    count = qs.count()
    return Response({"count": count, "page": page, "pages": max(1, -(-count // size)),
                     "results": [card_payload(c) for c in qs[(page - 1) * size: page * size]]})


@api_view(["POST"])
def buy(request):
    currency = request.data.get("currency", "coins")
    if currency not in ("coins", "diamonds"):
        return Response({"detail": "Bad currency."}, status=400)
    card = PlayerCard.objects.select_related(*CARD_RELATED).filter(pk=_int(request.data.get("card_id"))).first()
    if not card:
        return Response({"detail": "Card not found."}, status=404)
    price = card.price_coins if currency == "coins" else card.price_diamonds
    try:
        with transaction.atomic():
            apply_transaction(request.user, currency, -price, f"buy_card:{card.id}")
            inv = grant_card(request.user, card, "market")
    except InsufficientFunds:
        return Response({"detail": f"Not enough {currency}."}, status=400)
    return Response({"card": inventory_payload(inv), "wallet": wallet_payload(request.user)})


@api_view(["GET"])
def items(request):
    owned = dict(UserTrainingItem.objects.filter(user=request.user).values_list("item_id", "quantity"))
    return Response([{"id": i.id, "name": i.name, "tier": i.tier, "price_coins": i.price_coins, "owned": owned.get(i.id, 0)}
                     for i in TrainingItem.objects.order_by("tier")])


@api_view(["POST"])
def buy_item(request):
    item = TrainingItem.objects.filter(pk=_int(request.data.get("item_id"))).first()
    qty = _int(request.data.get("quantity"), 1)
    if not item or not 1 <= qty <= 20:
        return Response({"detail": "Bad item or quantity."}, status=400)
    try:
        with transaction.atomic():
            apply_transaction(request.user, "coins", -item.price_coins * qty, f"buy_item:{item.id}")
            row, _ = UserTrainingItem.objects.select_for_update().get_or_create(user=request.user, item=item)
            row.quantity += qty; row.save()
    except InsufficientFunds:
        return Response({"detail": "Not enough coins."}, status=400)
    return Response({"owned": row.quantity, "wallet": wallet_payload(request.user)})

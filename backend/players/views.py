import secrets

from django.db import transaction
from rest_framework.decorators import api_view
from rest_framework.response import Response

from accounts.models import UserProfile
from squad.models import Squad, SquadPlayer
from upgrades.models import TrainingItem, UserTrainingItem

from . import logic
from .models import Club, League, Nation, PlayerCard, PlayerInventory
from .services import CARD_RELATED, INV_RELATED, grant_card, inventory_payload


@api_view(["GET"])
def filters(request):
    return Response({
        "nations": list(Nation.objects.order_by("name").values("id", "name")),
        "leagues": list(League.objects.order_by("name").values("id", "name")),
        "clubs": list(Club.objects.order_by("name").values("id", "name", "league_id")),
        "positions": logic.POSITIONS, "card_types": logic.CARD_TYPES,
    })


@api_view(["GET"])
def inventory(request):
    qs = PlayerInventory.objects.filter(user=request.user).select_related(*INV_RELATED).order_by("-card__ovr", "id")
    return Response([inventory_payload(i, True) for i in qs])


@api_view(["GET"])
def starter_status(request):
    return Response({"claimed": request.user.profile.starter_gift_claimed})


@api_view(["POST"])
def starter_claim(request):
    formation = request.data.get("formation", "4-4-2")
    if formation not in logic.FORMATION_SPEC:
        return Response({"detail": "Unknown formation."}, status=400)
    if not PlayerCard.objects.exists():
        return Response({"detail": "Catalog is empty. Run: python manage.py seed_players"}, status=503)
    with transaction.atomic():
        profile = UserProfile.objects.select_for_update().get(user=request.user)
        if profile.starter_gift_claimed:
            return Response({"detail": "Starter gift already claimed."}, status=400)
        used, invs = [], []
        for s in logic.formation_slots(formation):
            ids = list(PlayerCard.objects.filter(ovr__gte=110, ovr__lte=122, player__position=s["pos"]).exclude(id__in=used).values_list("id", flat=True))
            if not ids:
                return Response({"detail": "Not enough cards in the catalog for the starter squad."}, status=503)
            cid = secrets.choice(ids); used.append(cid)
            invs.append(grant_card(request.user, PlayerCard.objects.get(pk=cid), "starter"))
        squad, _ = Squad.objects.get_or_create(user=request.user)
        squad.formation = formation; squad.save()
        SquadPlayer.objects.filter(squad=squad).delete()
        SquadPlayer.objects.bulk_create([SquadPlayer(squad=squad, slot=i, inventory=inv) for i, inv in enumerate(invs)])
        item = TrainingItem.objects.filter(tier=1).first()
        if item:
            row, _ = UserTrainingItem.objects.get_or_create(user=request.user, item=item)
            row.quantity += 3; row.save()
        profile.starter_gift_claimed = True; profile.save(update_fields=["starter_gift_claimed"])
    return Response({"claimed": True, "players": len(invs)})

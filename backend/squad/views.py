from django.db import transaction
from rest_framework.decorators import api_view
from rest_framework.response import Response

from players import logic
from players.models import PlayerInventory
from players.services import INV_RELATED, inventory_payload

from .models import TACTIC_FIELDS, Squad, SquadPlayer, Tactic

SP_RELATED = tuple("inventory__" + r for r in INV_RELATED)


def squad_payload(user):
    squad, _ = Squad.objects.get_or_create(user=user)
    sps = {sp.slot: sp for sp in squad.players.select_related(*SP_RELATED)}
    slots = logic.formation_slots(squad.formation)
    out, entries = [], []
    for i in range(18):
        sp, player, pen = sps.get(i), None, 0
        pos = slots[i]["pos"] if i < 11 else "SUB"
        if sp:
            player = inventory_payload(sp.inventory)
            if i < 11:
                pen = logic.position_penalty(sp.inventory.card.player.position, pos)
        if i < 11:
            entries.append((player["ovr"], sp.inventory.card.player.position, pos) if sp else None)
        item = {"slot": i, "pos": pos, "player": player, "penalty": pen}
        if i < 11:
            item.update(role=slots[i]["role"], depth=slots[i]["depth"], lat=slots[i]["lat"])
        out.append(item)
    return {"formation": squad.formation, "slots": out, "squad_ovr": logic.squad_ovr(entries), "complete": all(entries)}


@api_view(["GET"])
def formations(request):
    return Response({"names": list(logic.FORMATION_SPEC), "formations": {n: logic.formation_slots(n) for n in logic.FORMATION_SPEC}})


@api_view(["GET", "PUT"])
def squad(request):
    if request.method == "PUT":
        formation = request.data.get("formation")
        slots = request.data.get("slots", [])
        if formation not in logic.FORMATION_SPEC:
            return Response({"detail": "Unknown formation."}, status=400)
        if not isinstance(slots, list) or len(slots) > 18:
            return Response({"detail": "Bad slots."}, status=400)
        chosen = {}
        for s in slots:
            try:
                slot, inv_id = int(s["slot"]), s.get("inventory_id")
            except (KeyError, TypeError, ValueError):
                return Response({"detail": "Bad slot entry."}, status=400)
            if not 0 <= slot < 18 or slot in chosen:
                return Response({"detail": "Bad or duplicate slot."}, status=400)
            if inv_id is not None:
                chosen[slot] = int(inv_id)
        ids = list(chosen.values())
        if len(set(ids)) != len(ids):
            return Response({"detail": "A player can be placed only once."}, status=400)
        owned = set(PlayerInventory.objects.filter(user=request.user, id__in=ids).values_list("id", flat=True))
        if owned != set(ids):
            return Response({"detail": "You do not own one of these players."}, status=400)
        with transaction.atomic():
            sq, _ = Squad.objects.select_for_update().get_or_create(user=request.user)
            sq.formation = formation; sq.save()
            SquadPlayer.objects.filter(squad=sq).delete()
            SquadPlayer.objects.bulk_create([SquadPlayer(squad=sq, slot=k, inventory_id=v) for k, v in chosen.items()])
    return Response(squad_payload(request.user))


@api_view(["GET", "PUT"])
def tactic(request):
    t, _ = Tactic.objects.get_or_create(user=request.user)
    if request.method == "PUT":
        for f in TACTIC_FIELDS:
            if f in request.data:
                try:
                    v = int(request.data[f])
                except (TypeError, ValueError):
                    return Response({"detail": f"Bad value for {f}."}, status=400)
                if v not in (0, 1, 2):
                    return Response({"detail": f"{f} must be 0, 1 or 2."}, status=400)
                setattr(t, f, v)
        t.save()
    return Response({f: getattr(t, f) for f in TACTIC_FIELDS})


@api_view(["GET"])
def match_setup(request):
    """What the 3D match needs: formation, tactic and the 11 players with their (penalised) attributes."""
    sq, _ = Squad.objects.get_or_create(user=request.user)
    sps = {sp.slot: sp for sp in sq.players.select_related(*SP_RELATED)}
    slots = logic.formation_slots(sq.formation)
    if any(i not in sps for i in range(11)):
        return Response({"detail": "Fill all 11 positions in the Squad page first."}, status=400)
    players = []
    for i in range(11):
        inv = sps[i].inventory; card = inv.card; pl = card.player
        pen = logic.position_penalty(pl.position, slots[i]["pos"])
        attrs = logic.level_attrs(pl.attribute.values, pl.position, inv.level)
        players.append({"slot": i, "name": pl.name, "position": pl.position, "ovr": logic.effective_ovr(card.ovr, inv.level) - pen,
                        "attrs": logic.sim_attrs(attrs, pen)})
    t, _ = Tactic.objects.get_or_create(user=request.user)
    return Response({"formation": sq.formation, "tactic": {"press": t.pressing, "width": t.width, "depth": t.depth},
                     "squad_ovr": squad_payload(request.user)["squad_ovr"], "players": players})

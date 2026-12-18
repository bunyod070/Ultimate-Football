"""Pure game logic (no Django imports) so it can be unit-tested anywhere."""
import secrets

POSITIONS = ["GK", "CB", "LB", "RB", "CDM", "CM", "CAM", "LW", "RW", "ST"]
CARD_TYPES = ["Base", "Prime", "Legend", "Icon", "Ultimate", "TOTY", "TOTS", "Special Event"]

GROUP = {
    "GK": "GK",
    "CB": "CB", "LB": "CB", "RB": "CB",
    "CDM": "CM", "CM": "CM", "CAM": "CM",
    "LW": "ST", "RW": "ST", "ST": "ST",
}

CATEGORIES = {
    "ATTACK": ["shooting", "finishing", "shot_power", "long_shots", "curve", "fk_accuracy", "penalties", "volleys"],
    "PASS": ["passing", "vision", "crossing", "short_passing", "long_passing"],
    "DRIB": ["dribbling", "agility", "balance", "ball_control"],
    "PACE": ["pace", "acceleration", "sprint_speed"],
    "DEFEND": ["defending", "interceptions", "marking", "standing_tackle", "sliding_tackle"],
    "PHYS": ["physical", "stamina", "strength", "jumping", "aggression", "heading"],
    "MENTAL": ["reactions", "composure", "positioning"],
    "GK": ["gk_diving", "gk_handling", "gk_kicking", "gk_positioning", "gk_reflexes"],
}
ATTR_KEYS = [k for v in CATEGORIES.values() for k in v]  # 39 attributes

_OUT = {"GK": -90}
PROFILE = {
    "GK": {"ATTACK": -70, "PASS": -35, "DRIB": -45, "PACE": -30, "DEFEND": -60, "PHYS": -12, "MENTAL": 0, "GK": 4},
    "CB": {"ATTACK": -35, "PASS": -12, "DRIB": -18, "PACE": -8, "DEFEND": 5, "PHYS": 4, "MENTAL": -2, **_OUT},
    "LB": {"ATTACK": -25, "PASS": -5, "DRIB": -5, "PACE": 3, "DEFEND": -4, "PHYS": 0, "MENTAL": -3, **_OUT},
    "RB": {"ATTACK": -25, "PASS": -5, "DRIB": -5, "PACE": 3, "DEFEND": -4, "PHYS": 0, "MENTAL": -3, **_OUT},
    "CDM": {"ATTACK": -20, "PASS": 3, "DRIB": -6, "PACE": -7, "DEFEND": 2, "PHYS": 3, "MENTAL": 0, **_OUT},
    "CM": {"ATTACK": -12, "PASS": 5, "DRIB": 0, "PACE": -5, "DEFEND": -10, "PHYS": 0, "MENTAL": 1, **_OUT},
    "CAM": {"ATTACK": -3, "PASS": 6, "DRIB": 5, "PACE": -2, "DEFEND": -30, "PHYS": -8, "MENTAL": 1, **_OUT},
    "LW": {"ATTACK": -2, "PASS": -4, "DRIB": 6, "PACE": 7, "DEFEND": -35, "PHYS": -10, "MENTAL": -1, **_OUT},
    "RW": {"ATTACK": -2, "PASS": -4, "DRIB": 6, "PACE": 7, "DEFEND": -35, "PHYS": -10, "MENTAL": -1, **_OUT},
    "ST": {"ATTACK": 5, "PASS": -14, "DRIB": 0, "PACE": 2, "DEFEND": -38, "PHYS": 0, "MENTAL": 1, **_OUT},
}


def gen_attrs(rng, ovr, position):
    prof, out = PROFILE[position], {}
    for cat, keys in CATEGORIES.items():
        for k in keys:
            out[k] = max(15, min(150, ovr + prof[cat] + rng.randint(-5, 5)))
    return out


def face_stats(position, a):
    avg = lambda *k: round(sum(a.get(x, 80) for x in k) / len(k))
    if position == "GK":
        return [["DIV", a["gk_diving"]], ["HAN", a["gk_handling"]], ["KIC", a["gk_kicking"]],
                ["REF", a["gk_reflexes"]], ["SPD", a["pace"]], ["POS", a["gk_positioning"]]]
    return [["PAC", avg("pace", "acceleration", "sprint_speed")], ["SHO", avg("shooting", "finishing", "shot_power")],
            ["PAS", avg("passing", "vision", "short_passing")], ["DRI", avg("dribbling", "agility", "ball_control")],
            ["DEF", avg("defending", "interceptions", "standing_tackle")], ["PHY", avg("physical", "strength", "stamina")]]


# ---------------- prices ----------------
TYPE_MULT = {"Base": 1.0, "Prime": 1.15, "Legend": 1.5, "Icon": 1.8, "Ultimate": 1.35, "TOTY": 1.4, "TOTS": 1.3, "Special Event": 1.25}


def price_for(ovr, card_type):
    coins = int(round(400 * 1.12 ** (ovr - 85) * TYPE_MULT.get(card_type, 1.0), -1))
    return max(100, coins), max(1, coins // 60)


# ---------------- upgrades ----------------
MAX_LEVEL = 6
GROWTH = {
    "ST": ["shooting", "pace", "dribbling"],
    "CB": ["defending", "physical", "pace"],
    "CM": ["passing", "dribbling", "defending"],
    "GK": ["diving", "handling", "reflexes"],
}

def level_attrs(attrs, position, level):
    out = dict(attrs)
    for k in GROWTH[GROUP[position]]:
        if k in out:
            out[k] = min(150, out[k] + 2 * (level - 1))
    return out


def effective_ovr(base_ovr, level):
    return base_ovr + (level - 1)


def upgrade_cost(level):  # coins to go from `level` to `level + 1`
    return 400 * level * level


def required_tier(level):  # training item tier needed for level -> level + 1
    return (level + 1) // 2


# ---------------- squad ----------------
def position_penalty(card_pos, slot_pos):
    if card_pos == slot_pos:
        return 0
    if (card_pos == "GK") != (slot_pos == "GK"):
        return 30
    return 2 if GROUP[card_pos] == GROUP[slot_pos] else 8


def squad_ovr(entries):
    """entries: 11 items, each None or (effective_ovr, card_position, slot_position)."""
    total = 0
    for e in entries:
        if e:
            total += max(0, e[0] - position_penalty(e[1], e[2]))
    return min(133, round(total / 11))


FORMATION_SPEC = {  # (line kind, players, depth, half-width), back to front, GK implicit
    "4-3-3 Attack": [("DEF", 4, .2, .75), ("MID", 3, .45, .55), ("FWD", 3, .82, .7)],
    "4-3-3 Holding": [("DEF", 4, .2, .75), ("DM", 1, .33, 0), ("MID", 2, .5, .45), ("FWD", 3, .8, .7)],
    "4-2-3-1": [("DEF", 4, .2, .75), ("DM", 2, .36, .35), ("AM", 3, .58, .65), ("FWD", 1, .82, 0)],
    "4-4-2": [("DEF", 4, .2, .75), ("MID", 4, .48, .85), ("FWD", 2, .8, .3)],
    "4-4-2 Diamond": [("DEF", 4, .2, .75), ("DM", 1, .34, 0), ("MID", 2, .48, .6), ("AM", 1, .62, 0), ("FWD", 2, .82, .3)],
    "4-1-2-1-2 Narrow": [("DEF", 4, .2, .6), ("DM", 1, .34, 0), ("MID", 2, .48, .3), ("AM", 1, .62, 0), ("FWD", 2, .82, .2)],
    "3-5-2": [("DEF", 3, .18, .5), ("MID", 5, .5, .9), ("FWD", 2, .8, .3)],
    "3-4-3": [("DEF", 3, .18, .5), ("MID", 4, .48, .7), ("FWD", 3, .82, .7)],
    "5-3-2": [("DEF", 5, .2, .8), ("MID", 3, .46, .5), ("FWD", 2, .8, .3)],
    "5-4-1": [("DEF", 5, .2, .8), ("MID", 4, .46, .75), ("FWD", 1, .82, 0)],
    "4-1-4-1": [("DEF", 4, .2, .75), ("DM", 1, .33, 0), ("MID", 4, .55, .8), ("FWD", 1, .84, 0)],
    "4-2-2-2": [("DEF", 4, .2, .75), ("DM", 2, .36, .3), ("AM", 2, .6, .55), ("FWD", 2, .82, .3)],
    "4-3-2-1": [("DEF", 4, .2, .75), ("MID", 3, .45, .5), ("AM", 2, .65, .35), ("FWD", 1, .84, 0)],
    "4-3-1-2": [("DEF", 4, .2, .75), ("MID", 3, .45, .5), ("AM", 1, .64, 0), ("FWD", 2, .82, .3)],
    "4-5-1": [("DEF", 4, .2, .75), ("MID", 5, .5, .9), ("FWD", 1, .84, 0)],
}
LABELS = {
    ("DEF", 3): ["CB", "CB", "CB"], ("DEF", 4): ["LB", "CB", "CB", "RB"], ("DEF", 5): ["LB", "CB", "CB", "CB", "RB"],
    ("DM", 1): ["CM"], ("DM", 2): ["CM", "CM"], ("MID", 2): ["CM", "CM"], ("MID", 3): ["CM", "CM", "CM"],
    ("MID", 4): ["LW", "CM", "CM", "RW"], ("MID", 5): ["LW", "CM", "CM", "CM", "RW"],
    ("AM", 1): ["CAM"], ("AM", 2): ["CAM", "CAM"], ("AM", 3): ["LW", "CAM", "RW"],
    ("FWD", 1): ["ST"], ("FWD", 2): ["ST", "ST"], ("FWD", 3): ["LW", "ST", "RW"],
}
ROLE = {"DEF": "DEF", "DM": "MID", "MID": "MID", "AM": "MID", "FWD": "FWD"}


def formation_slots(name):
    slots = [{"pos": "GK", "role": "GK", "depth": 0.0, "lat": 0.0}]
    for kind, n, depth, w in FORMATION_SPEC[name]:
        for i in range(n):
            lat = 0.0 if n == 1 else round(-w + 2 * w * i / (n - 1), 3)
            slots.append({"pos": LABELS[(kind, n)][i], "role": ROLE[kind], "depth": depth, "lat": lat})
    return slots


# ---------------- packs ----------------
PACK_TIERS = {"A": (122, 124), "B": (114, 121), "C": (109, 113)}
PACK_ODDS = {"A": 5, "B": 15, "C": 80}  # percent of pack openings


def roll_pack_tier(rng=secrets):
    n = rng.randbelow(10000)
    return "A" if n < 500 else "B" if n < 2000 else "C"


# ---------------- bridge to the 3D match ----------------
def sim_attrs(attrs, penalty=0):
    sc = lambda v: max(30, min(95, round((v - penalty) * .76)))
    return {"pace": sc(attrs["pace"]), "shotPower": sc(attrs["shot_power"]), "shooting": sc(attrs["shooting"]),
            "passing": sc(attrs["passing"]), "defending": sc(attrs["defending"]), "stamina": sc(attrs["stamina"]),
            "dribbling": sc(attrs["dribbling"]), "reflexes": sc(attrs["gk_reflexes"]), "handling": sc(attrs["gk_handling"])}
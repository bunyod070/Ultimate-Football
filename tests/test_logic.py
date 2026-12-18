"""Pure-Python tests (no Django needed):  python -m unittest tests.test_logic -v   (run from the project root)"""
import os, random, sys, unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))
from players import catalog, logic  # noqa: E402


class FakeRng:
    def __init__(self, n): self.n = n
    def randbelow(self, _): return self.n


class LogicTests(unittest.TestCase):
    def test_15_formations_have_11_valid_slots(self):
        self.assertEqual(len(logic.FORMATION_SPEC), 15)
        for name in logic.FORMATION_SPEC:
            s = logic.formation_slots(name)
            self.assertEqual(len(s), 11, name)
            self.assertEqual(s[0]["pos"], "GK")
            for x in s:
                self.assertIn(x["pos"], logic.POSITIONS)
                self.assertLessEqual(abs(x["lat"]), 1)

    def test_pack_tier_boundaries_and_distribution(self):
        self.assertEqual(logic.roll_pack_tier(FakeRng(0)), "A")
        self.assertEqual(logic.roll_pack_tier(FakeRng(499)), "A")
        self.assertEqual(logic.roll_pack_tier(FakeRng(500)), "B")
        self.assertEqual(logic.roll_pack_tier(FakeRng(1999)), "B")
        self.assertEqual(logic.roll_pack_tier(FakeRng(2000)), "C")
        cnt = {"A": 0, "B": 0, "C": 0}
        for n in range(10000):
            cnt[logic.roll_pack_tier(FakeRng(n))] += 1
        self.assertEqual((cnt["A"], cnt["B"], cnt["C"]), (500, 1500, 8000))
        self.assertEqual(sum(logic.PACK_ODDS.values()), 100)

    def test_upgrade_growth_follows_position(self):
        a = logic.gen_attrs(random.Random(1), 110, "ST")
        up = logic.level_attrs(a, "ST", 6)
        for k in ("shooting", "finishing", "pace"): self.assertEqual(up[k], min(150, a[k] + 10))
        self.assertEqual(up["passing"], a["passing"])
        cb = logic.level_attrs(logic.gen_attrs(random.Random(1), 110, "CB"), "CB", 3)
        self.assertGreater(cb["heading"], logic.gen_attrs(random.Random(1), 110, "CB")["heading"])
        self.assertEqual(logic.effective_ovr(110, 6), 115)

    def test_upgrade_costs_increase(self):
        costs = [logic.upgrade_cost(l) for l in range(1, 6)]
        self.assertEqual(costs, sorted(costs)); self.assertEqual(len(set(costs)), 5)

    def test_prices_increase_with_ovr(self):
        prices = [logic.price_for(o, "Base")[0] for o in range(85, 125)]
        self.assertEqual(prices, sorted(prices))
        self.assertGreater(logic.price_for(110, "Icon")[0], logic.price_for(110, "Base")[0])

    def test_position_penalty_and_squad_ovr(self):
        self.assertEqual(logic.position_penalty("ST", "ST"), 0)
        self.assertEqual(logic.position_penalty("LW", "ST"), 2)
        self.assertEqual(logic.position_penalty("CB", "ST"), 8)
        self.assertEqual(logic.position_penalty("ST", "GK"), 30)
        full = [(100, "ST", "ST")] * 11
        wrong = [(100, "CB", "ST")] * 11
        self.assertEqual(logic.squad_ovr(full), 100)
        self.assertLess(logic.squad_ovr(wrong), 100)
        self.assertEqual(logic.squad_ovr([(130, "ST", "ST")] * 11), 130)
        self.assertEqual(logic.squad_ovr([(140, "ST", "ST")] * 11), 133)
        self.assertLess(logic.squad_ovr([None] * 11), 1)

    def test_sim_attrs_range(self):
        for pos in logic.POSITIONS:
            s = logic.sim_attrs(logic.gen_attrs(random.Random(3), 124, pos))
            for v in s.values(): self.assertTrue(30 <= v <= 95)


class CatalogTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls): cls.data = catalog.generate(27)

    def test_sizes_and_uniqueness(self):
        d = self.data
        self.assertEqual(len(d["leagues"]), 13); self.assertEqual(len(d["clubs"]), 78)
        names = [p["name"] for p in d["players"]]
        self.assertEqual(len(names), len(set(names))); self.assertGreaterEqual(len(names), 1200)
        self.assertEqual(len({c[0] for c in d["clubs"]}), 78)

    def test_ovr_range_and_attributes(self):
        for p in self.data["players"]:
            self.assertTrue(85 <= p["ovr"] <= 124)
            self.assertGreaterEqual(len(p["attrs"]), 30)
            self.assertEqual(set(p["attrs"]), set(logic.ATTR_KEYS))

    def test_pack_and_starter_pools_are_filled(self):
        ps = self.data["players"]
        for t, (lo, hi) in logic.PACK_TIERS.items():
            self.assertGreaterEqual(sum(1 for p in ps if lo <= p["ovr"] <= hi), 6, t)
        for pos in logic.POSITIONS:
            self.assertGreaterEqual(sum(1 for p in ps if p["position"] == pos and 110 <= p["ovr"] <= 122), 8, pos)
        # every formation can be filled by a starter squad without reusing a card
        for name in logic.FORMATION_SPEC:
            need = {}
            for s in logic.formation_slots(name): need[s["pos"]] = need.get(s["pos"], 0) + 1
            for pos, n in need.items():
                self.assertGreaterEqual(sum(1 for p in ps if p["position"] == pos and 110 <= p["ovr"] <= 122), n)

    def test_deterministic(self):
        self.assertEqual(catalog.generate(27)["players"][5]["name"], self.data["players"][5]["name"])


if __name__ == "__main__":
    unittest.main()

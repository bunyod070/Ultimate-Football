from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import Transaction
from accounts.services import apply_transaction
from packs.models import Pack, PackOpening
from players import logic
from players.models import Player, PlayerCard, PlayerInventory
from upgrades.models import TrainingItem, UserTrainingItem

User = get_user_model()


class UltimateTeamApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_players", verbosity=0)

    def setUp(self):
        self.u = User.objects.create_user("t1", password="Str0ng!Pass99")
        self.c = APIClient()
        self.c.force_authenticate(self.u)

    def card(self, **kw):
        return PlayerCard.objects.filter(**kw).order_by("price_coins").first()

    def test_seed(self):
        self.assertGreaterEqual(Player.objects.count(), 1200)
        self.assertTrue(Pack.objects.filter(code="ULTIMATE").exists())
        self.assertEqual(TrainingItem.objects.count(), 3)

    def test_market_filters_and_pagination(self):
        r = self.c.get("/api/market/cards/?position=GK&min_ovr=100&sort=ovr_asc&page_size=5").json()
        self.assertLessEqual(len(r["results"]), 5)
        for c in r["results"]:
            self.assertEqual(c["position"], "GK"); self.assertGreaterEqual(c["ovr"], 100)
        self.assertEqual(self.c.get("/api/market/cards/?category=goalkeepers").json()["results"][0]["position"], "GK")

    def test_buy_card_deducts_coins_and_adds_inventory(self):
        card = self.card(ovr__lte=88)
        r = self.c.post("/api/market/buy/", {"card_id": card.id, "currency": "coins"}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        self.u.wallet.refresh_from_db()
        self.assertEqual(self.u.wallet.coins, 1000 - card.price_coins)
        self.assertEqual(PlayerInventory.objects.filter(user=self.u, card=card).count(), 1)
        self.assertTrue(Transaction.objects.filter(wallet=self.u.wallet, reason=f"buy_card:{card.id}").exists())

    def test_duplicates_are_separate_rows(self):
        card = self.card(ovr__lte=86)
        apply_transaction(self.u, "coins", 5000, "test")
        for _ in range(2):
            self.assertEqual(self.c.post("/api/market/buy/", {"card_id": card.id}, format="json").status_code, 200)
        self.assertEqual(PlayerInventory.objects.filter(user=self.u, card=card).count(), 2)

    def test_buy_without_money_rejected(self):
        card = self.card(ovr__gte=120)
        r = self.c.post("/api/market/buy/", {"card_id": card.id, "currency": "coins"}, format="json")
        self.assertEqual(r.status_code, 400)
        self.u.wallet.refresh_from_db()
        self.assertEqual(self.u.wallet.coins, 1000)
        self.assertEqual(PlayerInventory.objects.filter(user=self.u).count(), 0)

    def test_open_pack(self):
        pack = Pack.objects.get(code="ULTIMATE")
        r = self.c.post("/api/packs/open/", {"pack_id": pack.id, "currency": "coins"}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        data = r.json(); lo, hi = logic.PACK_TIERS[data["tier"]]
        self.assertTrue(lo <= data["card"]["base_ovr"] <= hi)
        self.u.wallet.refresh_from_db()
        self.assertEqual(self.u.wallet.coins, 1000 - pack.price_coins)
        self.assertEqual(PackOpening.objects.filter(user=self.u).count(), 1)
        self.assertEqual(PlayerInventory.objects.filter(user=self.u, source="pack").count(), 1)

    def test_pack_without_money_rejected(self):
        pack = Pack.objects.get(code="ULTIMATE")
        apply_transaction(self.u, "coins", -1000, "test")
        r = self.c.post("/api/packs/open/", {"pack_id": pack.id, "currency": "coins"}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertEqual(PackOpening.objects.count(), 0)

    def test_upgrade_flow(self):
        inv = PlayerInventory.objects.create(user=self.u, card=self.card(ovr__lte=90))
        r = self.c.post("/api/upgrade/", {"inventory_id": inv.id}, format="json")
        self.assertEqual(r.status_code, 400)  # no training item yet
        item = TrainingItem.objects.get(tier=1)
        UserTrainingItem.objects.create(user=self.u, item=item, quantity=1)
        r = self.c.post("/api/upgrade/", {"inventory_id": inv.id}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        inv.refresh_from_db(); self.u.wallet.refresh_from_db()
        self.assertEqual(inv.level, 2)
        self.assertEqual(self.u.wallet.coins, 1000 - logic.upgrade_cost(1))
        self.assertEqual(UserTrainingItem.objects.get(user=self.u, item=item).quantity, 0)

    def test_cannot_upgrade_someone_elses_player(self):
        other = User.objects.create_user("t2", password="Str0ng!Pass99")
        inv = PlayerInventory.objects.create(user=other, card=self.card(ovr__lte=90))
        self.assertEqual(self.c.post("/api/upgrade/", {"inventory_id": inv.id}, format="json").status_code, 404)

    def test_starter_gift_once_and_squad_filled(self):
        r = self.c.post("/api/starter/claim/", {"formation": "4-3-3 Attack"}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(PlayerInventory.objects.filter(user=self.u, source="starter").count(), 11)
        for inv in PlayerInventory.objects.filter(user=self.u):
            self.assertTrue(110 <= inv.card.ovr <= 122)
        self.assertEqual(self.c.post("/api/starter/claim/", {}, format="json").status_code, 400)
        sq = self.c.get("/api/squad/").json()
        self.assertTrue(sq["complete"]); self.assertEqual(sq["formation"], "4-3-3 Attack")
        self.assertTrue(all(s["penalty"] == 0 for s in sq["slots"][:11]))
        self.assertTrue(110 <= sq["squad_ovr"] <= 122)
        setup = self.c.get("/api/match-setup/").json()
        self.assertEqual(len(setup["players"]), 11)

    def test_squad_put_validation(self):
        self.c.post("/api/starter/claim/", {}, format="json")
        invs = list(PlayerInventory.objects.filter(user=self.u))
        other = User.objects.create_user("t3", password="Str0ng!Pass99")
        foreign = PlayerInventory.objects.create(user=other, card=self.card(ovr__lte=90))
        bad = self.c.put("/api/squad/", {"formation": "4-4-2", "slots": [{"slot": 0, "inventory_id": foreign.id}]}, format="json")
        self.assertEqual(bad.status_code, 400)
        dup = self.c.put("/api/squad/", {"formation": "4-4-2", "slots": [{"slot": 0, "inventory_id": invs[0].id}, {"slot": 1, "inventory_id": invs[0].id}]}, format="json")
        self.assertEqual(dup.status_code, 400)
        badf = self.c.put("/api/squad/", {"formation": "9-9-9", "slots": []}, format="json")
        self.assertEqual(badf.status_code, 400)
        ok = self.c.put("/api/squad/", {"formation": "4-4-2", "slots": [{"slot": i, "inventory_id": inv.id} for i, inv in enumerate(invs)]}, format="json")
        self.assertEqual(ok.status_code, 200)
        self.assertEqual(self.c.get("/api/match-setup/").status_code, 200)

    def test_match_setup_requires_full_squad(self):
        self.assertEqual(self.c.get("/api/match-setup/").status_code, 400)

    def test_tactic_validation(self):
        self.assertEqual(self.c.put("/api/tactic/", {"pressing": 2, "width": 0}, format="json").json()["pressing"], 2)
        self.assertEqual(self.c.put("/api/tactic/", {"pressing": 7}, format="json").status_code, 400)

    def test_formations_endpoint(self):
        d = self.c.get("/api/formations/").json()
        self.assertEqual(len(d["names"]), 15)

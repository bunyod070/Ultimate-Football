from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient

from .models import Transaction
from .services import InsufficientFunds, apply_transaction

User = get_user_model()


class AuthApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.c = APIClient()

    def test_health(self):
        self.assertEqual(self.c.get("/api/health/").json()["status"], "ok")

    def test_register_creates_profile_wallet_and_welcome_ledger(self):
        r = self.c.post("/api/auth/register/", {"username": "messi10", "password": "Str0ng!Pass99"}, format="json")
        self.assertEqual(r.status_code, 201)
        u = User.objects.get(username="messi10")
        self.assertEqual((u.wallet.coins, u.wallet.diamonds), (1000, 10))
        self.assertEqual(u.wallet.transactions.count(), 2)
        self.assertEqual(self.c.get("/api/me/").json()["username"], "messi10")

    def test_register_validation(self):
        self.assertEqual(self.c.post("/api/auth/register/", {"username": "a", "password": "Str0ng!Pass99"}, format="json").status_code, 400)
        self.assertEqual(self.c.post("/api/auth/register/", {"username": "okname", "password": "123"}, format="json").status_code, 400)

    def test_duplicate_username(self):
        User.objects.create_user("dup", password="Str0ng!Pass99")
        r = self.c.post("/api/auth/register/", {"username": "DUP", "password": "Str0ng!Pass99"}, format="json")
        self.assertEqual(r.status_code, 400)

    def test_login_logout(self):
        User.objects.create_user("bob_x", password="Str0ng!Pass99")
        self.assertEqual(self.c.post("/api/auth/login/", {"username": "bob_x", "password": "bad"}, format="json").status_code, 400)
        self.assertEqual(self.c.post("/api/auth/login/", {"username": "bob_x", "password": "Str0ng!Pass99"}, format="json").status_code, 200)
        self.assertEqual(self.c.post("/api/auth/logout/").status_code, 204)
        self.assertIn(self.c.get("/api/me/").status_code, (401, 403))

    def test_wallet_requires_auth(self):
        self.assertIn(self.c.get("/api/wallet/").status_code, (401, 403))


class WalletServiceTests(TestCase):
    def setUp(self):
        self.u = User.objects.create_user("w", password="Str0ng!Pass99")

    def test_debit_credit(self):
        apply_transaction(self.u, Transaction.COINS, -400, "test")
        self.u.wallet.refresh_from_db()
        self.assertEqual(self.u.wallet.coins, 600)
        apply_transaction(self.u, Transaction.COINS, 50, "test")
        self.u.wallet.refresh_from_db()
        self.assertEqual(self.u.wallet.coins, 650)

    def test_overdraft_rejected_and_not_ledgered(self):
        before = self.u.wallet.transactions.count()
        with self.assertRaises(InsufficientFunds):
            apply_transaction(self.u, Transaction.COINS, -5000, "test")
        self.u.wallet.refresh_from_db()
        self.assertEqual(self.u.wallet.coins, 1000)
        self.assertEqual(self.u.wallet.transactions.count(), before)

    def test_invalid_input(self):
        with self.assertRaises(ValueError):
            apply_transaction(self.u, "gems", 5, "x")
        with self.assertRaises(ValueError):
            apply_transaction(self.u, Transaction.COINS, 0, "x")

from django.db import transaction as db_transaction

from .models import Transaction, Wallet


class InsufficientFunds(Exception):
    pass


@db_transaction.atomic
def apply_transaction(user, currency, amount, reason):
    """The ONLY place wallet balances change. Row-locked, atomic, ledgered."""
    if currency not in (Transaction.COINS, Transaction.DIAMONDS):
        raise ValueError("Unknown currency")
    if not isinstance(amount, int) or amount == 0:
        raise ValueError("Amount must be a non-zero integer")
    wallet = Wallet.objects.select_for_update().get(user=user)
    new_balance = getattr(wallet, currency) + amount
    if new_balance < 0:
        raise InsufficientFunds(currency)
    setattr(wallet, currency, new_balance)
    wallet.save(update_fields=[currency])
    return Transaction.objects.create(
        wallet=wallet, currency=currency, amount=amount, balance_after=new_balance, reason=reason
    )

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Transaction, UserProfile, Wallet
from .services import apply_transaction


@receiver(post_save, sender=get_user_model())
def create_profile_and_wallet(sender, instance, created, **kwargs):
    if not created:
        return
    UserProfile.objects.create(user=instance, display_name=instance.username)
    Wallet.objects.create(user=instance)
    if settings.WELCOME_COINS:
        apply_transaction(instance, Transaction.COINS, settings.WELCOME_COINS, "welcome_bonus")
    if settings.WELCOME_DIAMONDS:
        apply_transaction(instance, Transaction.DIAMONDS, settings.WELCOME_DIAMONDS, "welcome_bonus")

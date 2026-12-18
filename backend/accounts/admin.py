from django.contrib import admin
from .models import Transaction, UserProfile, Wallet

admin.site.register(UserProfile)
admin.site.register(Wallet)
admin.site.register(Transaction)

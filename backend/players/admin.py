from django.contrib import admin
from .models import Club, League, Nation, Player, PlayerAttribute, PlayerCard, PlayerInventory

for m in (Nation, League, Club, PlayerAttribute, PlayerInventory):
    admin.site.register(m)


@admin.register(Player)
class PlayerAdmin(admin.ModelAdmin):
    list_display = ("name", "position", "club", "nation")
    search_fields = ("name",)


@admin.register(PlayerCard)
class PlayerCardAdmin(admin.ModelAdmin):
    list_display = ("player", "card_type", "ovr", "price_coins")
    list_filter = ("card_type",)

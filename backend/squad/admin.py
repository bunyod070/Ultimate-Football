from django.contrib import admin
from .models import Squad, SquadPlayer, Tactic

for m in (Squad, SquadPlayer, Tactic):
    admin.site.register(m)

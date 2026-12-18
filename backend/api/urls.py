from django.urls import path

from accounts import views as acc
from market import views as market
from packs import views as packs
from players import views as players
from squad import views as squad
from upgrades import views as upgrades
from . import views

urlpatterns = [
    path("health/", views.health),
    path("csrf/", acc.csrf),
    path("auth/register/", acc.RegisterView.as_view()),
    path("auth/login/", acc.LoginView.as_view()),
    path("auth/logout/", acc.LogoutView.as_view()),
    path("me/", acc.MeView.as_view()),
    path("wallet/", acc.WalletView.as_view()),
    path("catalog/filters/", players.filters),
    path("inventory/", players.inventory),
    path("starter/status/", players.starter_status),
    path("starter/claim/", players.starter_claim),
    path("market/cards/", market.cards),
    path("market/buy/", market.buy),
    path("market/items/", market.items),
    path("market/buy-item/", market.buy_item),
    path("packs/", packs.packs),
    path("packs/open/", packs.open_pack),
    path("upgrade/rules/", upgrades.rules),
    path("upgrade/", upgrades.upgrade),
    path("formations/", squad.formations),
    path("squad/", squad.squad),
    path("tactic/", squad.tactic),
    path("match-setup/", squad.match_setup),
]

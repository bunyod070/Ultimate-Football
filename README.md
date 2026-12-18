# ULTIMATE FOOTBALL 27 — ZIP 2: Ultimate Team + playable 3D match

## Run (Windows / macOS / Linux)
```
cd ultimate_football_27
python -m venv venv
venv\Scripts\activate          # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
cd backend
python manage.py makemigrations accounts players upgrades packs squad market
python manage.py migrate
python manage.py seed_players       # creates ~1250 players, 78 clubs, 13 leagues, packs, training items
python manage.py test               # Django tests (needs the steps above, ~1 min)
python manage.py runserver
```
Open http://127.0.0.1:8000/ — register, claim the **Starter gift** on Home, then try Squad, Market, Packs, Players, Tactics and **Play**.
The game loads Three.js from a CDN, so you need internet.

Tests without Django (optional):
```
python -m unittest tests.test_logic -v      # from the project root: prices, pack odds, upgrades, formations, catalog
node tests/sim_headless.mjs                 # needs Node.js: plays full 3D-match simulations headless
```
If you reuse an old folder/database, delete `backend/db.sqlite3` first or run `python manage.py migrate` after makemigrations.

PostgreSQL: set env `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST` (otherwise SQLite is used).
Production: set `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, `DJANGO_ALLOWED_HOSTS`.

## What Phase 1 contains (all working code, no placeholders)
- Django project, settings (SQLite/PostgreSQL switch), static + template serving of `frontend/`
- `accounts`: UserProfile, Wallet (DB-enforced non-negative), Transaction ledger
- `accounts/services.apply_transaction`: the ONLY way balances change (atomic, row-locked, ledgered)
- API: `/api/health/ csrf/ auth/register/ auth/login/ auth/logout/ me/ wallet/`
- Security: session auth, CSRF, auth rate limiting (20/min), password validators, server-only game constants
- Frontend shell: login/register, wallet bar, 10-page navigation (only Home is live; others state their phase)
- Tests: auth flow, validation, wallet debit/credit, overdraft rejection

## Not done yet (honest status)
Everything from Phase 2 onward: players DB, squad, market, packs, Three.js stadium, models/animations, Rapier physics, AI, match engine, rules, controls.
`frontend/assets/*` are empty: GLB player models, stadium textures and sounds are NOT included.

## Architecture (target)
Server (Django) = source of truth: accounts, wallet, players, cards, market, pack RNG (`secrets`), upgrades, match-result validation.
Client (Three.js) = simulation + rendering. Match engine runs in fixed-timestep loop (physics 60 Hz, AI 10–30 Hz, render separate),
modules: GameLoop, PhysicsEngine(Rapier), PlayerController, PlayerAI, GoalkeeperAI, BallController, TeamAI, TacticalEngine,
RuleEngine, RefereeEngine, MatchTimer, CameraController, AnimationController, AudioController, MatchStatistics — one shared MatchState.
Client submits a match summary (+ event log) to `/api/matches/`; server validates plausibility before granting rewards (anti-cheat).
Apps are added per phase: players/clubs/leagues (P2), squad/tactics/market/packs/upgrades (P3), matches/statistics/rewards/tournaments (P8–10).

## Assets needed later (Phase 4–5)
- Player model: rigged humanoid GLB (Mixamo-compatible skeleton), <15k tris, 1–2 textures 1024px, separate kit texture.
- Animations: GLB clips named exactly as in your list (idle, run, sprint, pass, shoot, tackle, gk_dive …).
- Use only models/portraits/logos you have rights to; real names/logos need licences.


## ZIP 1 — what the match contains
- 22 players (4-4-2 / 4-3-3 / 3-5-2 for you, random formation for the bot), real-time 3D stadium (striped pitch, lines, goals with nets, flags, stands with instanced crowd, ad boards, floodlight towers)
- Ball physics (own implementation): gravity, air drag, bounce, rolling friction, spin curve, goalposts + crossbar, net
- Bot AI: formation anchors, pressing, support runs, passing (lane/openness scoring), shooting, tackles, goalkeeper AI (positioning, catching, parrying, distribution). Easy/Medium/Hard differ by decisions/accuracy, not speed
- Rules: kick-off, goal, throw-in, corner, goal kick, two 3-minute halves (45 game minutes each), half-time screen with formation change, full time
- Controls: keyboard (see Play page), touch joystick + buttons on phones/tablets, 3 cameras (C), 4 graphics levels, FPS monitor with automatic downgrade, synthesized sounds + volume

## Honest status: NOT in ZIP 1 yet
Offside, fouls/cards/penalties, extra time + shootout, substitutions, VAR, 15 tactics (3 formations only), swapping sides at half-time,
GLB models/skeletal animation (players are built from simple 3D shapes with procedural animation), Rapier.js (own physics instead),
saving match results to the server, player database, market, packs, upgrades, squad builder (all planned for ZIP 2/3).
The 3D view could not be run in a browser while building: the logic was tested headless, the rendering code only smoke-tested with a stub. If something looks wrong, send a screenshot.


## ZIP 2 — Ultimate Team
- **Database:** Nation, League, Club, Player, PlayerAttribute (39 attributes), PlayerCard, PlayerInventory (duplicates = separate rows), TrainingItem, UserTrainingItem, PlayerUpgrade, Pack, PackOpening, Squad, SquadPlayer, Tactic (+ Wallet/Transaction/UserProfile from ZIP 1)
- **Catalog:** 13 leagues (names from your list), 78 clubs, ~1250 players, OVR 85-124. **All clubs and players are ORIGINAL FICTIONAL data** so there are no licence problems.
  To load your own licensed dataset: `python manage.py import_players mydata.json` (format in the command's help).
- **Market:** categories, search + filters (OVR, position, club, league, nation, price, card type), buy with coins or diamonds, training items. Prices grow with OVR.
- **Packs:** server-side secure random (`secrets`): tier A (OVR 122-124) 5%, B (114-121) 15%, C (109-113) 80%; saved as Transaction + PackOpening; animated opening with particles and synthesized sound.
- **Upgrades:** level 1-6, position-based growth (ST: shooting/finishing/pace, CB: defending/physical/heading, CM: passing/vision/stamina, GK: reflexes/diving/handling), cost grows per level, needs a training item; balance checked on the server.
- **Squad builder:** 15 formations, drag-and-drop (or tap-tap), 7 subs, out-of-position penalty, Squad OVR.
- **Tactics:** formation + pressing/width/depth really change the 3D match; the other 6 settings are saved only.
- **Starter gift:** one time, 11 players with OVR 110-122 + 3 training items, squad is filled automatically.
- **Connected to the match:** "Play" can use your squad (names, penalised attributes, formation, tactic).
- **Security:** all balances/levels/results are changed only on the server; every purchase/upgrade/pack is one atomic transaction.

## Honest status of ZIP 2
- The Django code could NOT be executed while building (Django is not installable in my sandbox). The pure game logic (prices, pack odds, upgrades, formations, catalog generation) has 11 passing tests; the Django views/models/tests (`backend/api/test_ultimate_team.py`) and all new pages are untested here. Send me any error from `makemigrations`, `seed_players`, `python manage.py test` or the browser.
- Not done yet (ZIP 3): offside/fouls/cards/penalties, extra time + shootout, substitutions in match, saving match results, Profile/Events/Settings pages, tournaments, achievements, daily rewards, real portraits (cards show initials), real 2026/27 data.

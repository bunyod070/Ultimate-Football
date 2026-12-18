import random

SQUAD_POS = ["GK", "CB", "LB", "RB", "CDM", "CM", "CAM", "LW", "RW", "ST"]

PREF = [
    "North", "South", "East", "West", "Central", "Royal", "United", "Athletic",
    "Sporting", "Real", "Inter", "Dynamo", "Lokomotiv", "Albion", "Rovers",
    "City", "Town", "Park", "Valley", "Ridge", "Harbor", "Bay", "Crown",
    "Star", "Golden", "Silver", "Iron", "Red", "Blue", "White", "Green",
    "Black", "Grand", "Metro", "Olympic", "Apex", "Nova", "Titan", "Falcon",
    "Eagle", "Lion", "Wolf", "Tiger", "Bull", "Storm", "Wind", "Frost",
]

SUF = [
    "ton", "ford", "field", "wood", "burg", "ville", "shire", "land",
    "port", "stead", "brook", "dale", "crest", "view", "gard", "haven",
]

CLUB_END = ["United", "City", "Athletic", "Rovers", "Albion", "FC"]

NATIONS = [
    ("ARG", "Argentina"),
    ("BRA", "Brazil"),
    ("FRA", "France"),
    ("ENG", "England"),
    ("ESP", "Spain"),
    ("GER", "Germany"),
    ("POR", "Portugal"),
    ("ITA", "Italy"),
    ("BEL", "Belgium"),
    ("UZB", "Uzbekistan"),
]

LEAGUES = [
    ("Premier League", "England"),
    ("La Liga", "Spain"),
    ("Serie A", "Italy"),
    ("Bundesliga", "Germany"),
    ("Ligue 1", "France"),
    ("Super League", "Uzbekistan"),
]

STAR_PLAYERS = {
    "ARG": [
        ("Lionel Messi", "RW", 124, 38),
        ("Lautaro Martinez", "ST", 121, 28),
        ("Julian Alvarez", "ST", 119, 26),
        ("Emiliano Martinez", "GK", 120, 33),
        ("Enzo Fernandez", "CM", 118, 25),
        ("Alexis Mac Allister", "CM", 119, 27),
        ("Cristian Romero", "CB", 120, 28),
        ("Lisandro Martinez", "CB", 118, 28),
        ("Nahuel Molina", "RB", 116, 28),
        ("Nicolas Tagliafico", "LB", 115, 33),
        ("Rodrigo De Paul", "CM", 117, 32),
        ("Giovani Lo Celso", "CAM", 115, 30),
        ("Angel Di Maria", "RW", 118, 37),
        ("Paulo Dybala", "CAM", 118, 32),
        ("Alejandro Garnacho", "LW", 116, 22),
        ("Thiago Almada", "CAM", 115, 25),
        ("Exequiel Palacios", "CDM", 115, 28),
        ("Geronimo Rulli", "GK", 114, 34),
        ("Marcos Acuna", "LB", 114, 34),
        ("Facundo Buonanotte", "CAM", 113, 21),
    ],
    "BRA": [
        ("Neymar Jr", "LW", 122, 34),
        ("Vinicius Junior", "LW", 123, 26),
        ("Rodrygo Goes", "RW", 120, 25),
        ("Alisson Becker", "GK", 121, 33),
        ("Ederson Moraes", "GK", 120, 32),
        ("Marquinhos", "CB", 119, 32),
        ("Gabriel Magalhaes", "CB", 119, 28),
        ("Bruno Guimaraes", "CM", 119, 28),
        ("Lucas Paqueta", "CAM", 117, 29),
        ("Casemiro", "CDM", 117, 34),
        ("Raphinha", "RW", 119, 29),
        ("Endrick", "ST", 116, 20),
        ("Gabriel Martinelli", "LW", 117, 25),
        ("Savinho", "RW", 115, 22),
        ("Yan Couto", "RB", 114, 24),
        ("Carlos Augusto", "LB", 114, 27),
        ("Andre Trindade", "CDM", 115, 25),
        ("Douglas Luiz", "CM", 116, 28),
        ("Bremer", "CB", 118, 29),
        ("Estevao Willian", "RW", 115, 19),
    ],
    "FRA": [
        ("Kylian Mbappe", "ST", 124, 27),
        ("Antoine Griezmann", "CAM", 120, 35),
        ("William Saliba", "CB", 121, 25),
        ("Aurelien Tchouameni", "CDM", 119, 26),
        ("Eduardo Camavinga", "CM", 119, 23),
        ("Mike Maignan", "GK", 120, 31),
        ("Theo Hernandez", "LB", 120, 29),
        ("Jules Kounde", "RB", 118, 27),
        ("Ousmane Dembele", "RW", 119, 29),
        ("Warren Zaire-Emery", "CM", 117, 20),
        ("Michael Olise", "RW", 118, 24),
        ("Bradley Barcola", "LW", 117, 24),
        ("Ibrahima Konate", "CB", 118, 27),
        ("Dayot Upamecano", "CB", 116, 27),
        ("Christopher Nkunku", "CAM", 117, 28),
        ("Marcus Thuram", "ST", 117, 29),
        ("Randal Kolo Muani", "ST", 115, 27),
        ("Youssouf Fofana", "CDM", 115, 27),
        ("Malo Gusto", "RB", 115, 23),
        ("Lucas Chevalier", "GK", 115, 25),
    ],
    "ENG": [
        ("Harry Kane", "ST", 123, 33),
        ("Jude Bellingham", "CAM", 123, 23),
        ("Bukayo Saka", "RW", 121, 25),
        ("Phil Foden", "CAM", 121, 26),
        ("Declan Rice", "CDM", 120, 27),
        ("Cole Palmer", "CAM", 120, 24),
        ("Trent Alexander-Arnold", "RB", 119, 28),
        ("John Stones", "CB", 118, 32),
        ("Marc Guehi", "CB", 117, 26),
        ("Jordan Pickford", "GK", 116, 32),
        ("Ollie Watkins", "ST", 117, 30),
        ("Anthony Gordon", "LW", 117, 25),
        ("Kobbie Mainoo", "CM", 116, 21),
        ("Adam Wharton", "CDM", 115, 22),
        ("Eberechi Eze", "CAM", 116, 28),
        ("James Maddison", "CAM", 116, 29),
        ("Jarrod Bowen", "RW", 116, 29),
        ("Levi Colwill", "CB", 115, 23),
        ("Rico Lewis", "RB", 114, 21),
        ("Dean Henderson", "GK", 114, 29),
    ],
    "ESP": [
        ("Rodri Hernandez", "CDM", 123, 30),
        ("Lamine Yamal", "RW", 121, 19),
        ("Nico Williams", "LW", 119, 24),
        ("Pedri Gonzalez", "CM", 120, 23),
        ("Gavi", "CM", 118, 22),
        ("Dani Olmo", "CAM", 119, 28),
        ("Unai Simon", "GK", 118, 29),
        ("Dani Carvajal", "RB", 118, 34),
        ("Robin Le Normand", "CB", 116, 29),
        ("Pau Cubarsi", "CB", 116, 19),
        ("Alejandro Grimaldo", "LB", 118, 31),
        ("Marc Cucurella", "LB", 116, 28),
        ("Fabian Ruiz", "CM", 117, 30),
        ("Mikel Merino", "CM", 116, 30),
        ("Fermin Lopez", "CAM", 115, 23),
        ("Alex Baena", "LW", 116, 25),
        ("Alvaro Morata", "ST", 115, 33),
        ("Samu Omorodion", "ST", 115, 22),
        ("David Raya", "GK", 118, 31),
        ("Pedro Porro", "RB", 116, 27),
    ],
    "GER": [
        ("Toni Kroos", "CM", 122, 36),
        ("Jamal Musiala", "CAM", 122, 23),
        ("Florian Wirtz", "CAM", 122, 23),
        ("Joshua Kimmich", "CDM", 120, 31),
        ("Antonio Rudiger", "CB", 120, 33),
        ("Kai Havertz", "ST", 118, 27),
        ("Niclas Fullkrug", "ST", 116, 33),
        ("Nico Schlotterbeck", "CB", 117, 26),
        ("Jonathan Tah", "CB", 117, 30),
        ("Marc-Andre ter Stegen", "GK", 119, 34),
        ("Alexander Nubel", "GK", 114, 30),
        ("David Raum", "LB", 115, 28),
        ("Maximilian Mittelstadt", "LB", 114, 29),
        ("Aleksandar Pavlovic", "CDM", 116, 22),
        ("Pascal Gross", "CM", 115, 35),
        ("Leroy Sane", "RW", 117, 30),
        ("Serge Gnabry", "LW", 116, 31),
        ("Karim Adeyemi", "LW", 115, 24),
        ("Chris Fuhrich", "LW", 114, 28),
        ("Tim Kleindienst", "ST", 114, 31),
    ],
    "POR": [
        ("Cristiano Ronaldo", "ST", 124, 41),
        ("Bruno Fernandes", "CAM", 121, 32),
        ("Bernardo Silva", "CAM", 120, 32),
        ("Rafael Leao", "LW", 120, 27),
        ("Ruben Dias", "CB", 120, 29),
        ("Vitinha", "CM", 119, 26),
        ("Joao Neves", "CDM", 118, 22),
        ("Joao Palhinha", "CDM", 117, 31),
        ("Nuno Mendes", "LB", 118, 24),
        ("Diogo Dalot", "RB", 117, 27),
        ("Diogo Costa", "GK", 118, 27),
        ("Goncalo Inacio", "CB", 116, 25),
        ("Antonio Silva", "CB", 116, 22),
        ("Pedro Neto", "RW", 117, 26),
        ("Francisco Conceicao", "RW", 116, 23),
        ("Diogo Jota", "ST", 117, 29),
        ("Goncalo Ramos", "ST", 116, 25),
        ("Matheus Nunes", "CM", 115, 28),
        ("Ruben Neves", "CDM", 116, 29),
        ("Jose Sa", "GK", 113, 33),
    ],
    "ITA": [
        ("Gianluigi Donnarumma", "GK", 120, 27),
        ("Nicolo Barella", "CM", 121, 29),
        ("Alessandro Bastoni", "CB", 120, 27),
        ("Riccardo Calafiori", "CB", 118, 24),
        ("Federico Dimarco", "LB", 119, 29),
        ("Giovanni Di Lorenzo", "RB", 117, 33),
        ("Sandro Tonali", "CDM", 118, 26),
        ("Lorenzo Pellegrini", "CAM", 117, 30),
        ("Davide Frattesi", "CM", 116, 27),
        ("Federico Chiesa", "RW", 117, 29),
        ("Mateo Retegui", "ST", 117, 27),
        ("Moise Kean", "ST", 115, 26),
        ("Guglielmo Vicario", "GK", 117, 30),
        ("Gianluca Mancini", "CB", 115, 30),
        ("Destiny Udogie", "LB", 116, 23),
        ("Andrea Cambiaso", "RB", 115, 26),
        ("Samuele Ricci", "CDM", 115, 25),
        ("Mattia Zaccagni", "LW", 115, 31),
        ("Matteo Politano", "RW", 114, 33),
        ("Giacomo Raspadori", "ST", 114, 26),
    ],
    "BEL": [
        ("Kevin De Bruyne", "CAM", 122, 35),
        ("Jeremy Doku", "LW", 118, 24),
        ("Lois Openda", "ST", 118, 26),
        ("Youri Tielemans", "CM", 117, 29),
        ("Amadou Onana", "CDM", 117, 25),
        ("Romelu Lukaku", "ST", 117, 33),
        ("Leandro Trossard", "LW", 117, 31),
        ("Charles De Ketelaere", "CAM", 116, 25),
        ("Timothy Castagne", "RB", 114, 30),
        ("Maxim De Cuyper", "LB", 114, 25),
        ("Wout Faes", "CB", 113, 28),
        ("Zeno Debast", "CB", 114, 23),
        ("Koen Casteels", "GK", 115, 34),
        ("Matz Sels", "GK", 113, 34),
        ("Johan Bakayoko", "RW", 116, 23),
        ("Arthur Theate", "CB", 114, 26),
        ("Aster Vranckx", "CM", 113, 23),
        ("Alexis Saelemaekers", "RW", 114, 27),
        ("Dodi Lukebakio", "RW", 114, 29),
        ("Romeo Lavia", "CDM", 115, 22),
    ],
    "UZB": [
        ("Abduqodir Khusanov", "CB", 119, 22),
        ("Abbosbek Fayzullaev", "CAM", 118, 23),
        ("Eldor Shomurodov", "ST", 116, 31),
        ("Jaloliddin Masharipov", "LW", 115, 33),
        ("Oston Urunov", "RW", 115, 25),
        ("Otabek Shukurov", "CDM", 114, 30),
        ("Odiljon Hamrobekov", "CDM", 113, 30),
        ("Azizbek Turgunboev", "RW", 113, 32),
        ("Khojiakbar Alijonov", "RB", 113, 29),
        ("Farrukh Sayfiev", "LB", 112, 35),
        ("Rustam Ashurmatov", "CB", 112, 30),
        ("Umarbek Eshmurodov", "CB", 112, 33),
        ("Utkir Yusupov", "GK", 113, 35),
        ("Abduvohid Nematov", "GK", 112, 25),
        ("Hojimat Erkinov", "LW", 113, 25),
        ("Jasurbek Jaloliddinov", "CAM", 112, 24),
        ("Diyor Kholmatov", "CM", 112, 24),
        ("Sherzod Nasrullaev", "LB", 112, 28),
        ("Husniddin Aliqulov", "CB", 113, 27),
        ("Bobur Abdikholikov", "ST", 111, 29),
    ],
}

FIRST_NAMES = [
    "Liam", "Noah", "Lucas", "Mateo", "Leo", "Oliver", "Ethan", "Gabriel",
    "Daniel", "Samuel", "David", "Adrian", "Martin", "Tomas", "Rayan", "Adam",
]

LAST_NAMES = [
    "Silva", "Santos", "Costa", "Pereira", "Almeida", "Gomez", "Perez",
    "Lopez", "Ruiz", "Torres", "Moretti", "Rossi", "Conti", "Meyer",
    "Weber", "Schmidt", "Dubois", "Laurent", "Bernard", "Smith",
]


def _build_clubs(rng):
    clubs = []
    used_names = set()
    for league, _country in LEAGUES:
        for _ in range(6):
            while True:
                base = f"{rng.choice(PREF)}{rng.choice(SUF)}"
                end = rng.choice(CLUB_END)
                name = f"{base} {end}"
                if name not in used_names:
                    used_names.add(name)
                    break
            clubs.append((name, league))
    return clubs


def _card_type_for(ovr):
    """TO'G'RILANGAN: ovr bo'yicha 4 xil toifa.
    COMMON = yopiq (boshlang'ich / sotib olinadigan)
    RARE   = o'rtacha ochilgan
    SPECIAL = yuqori, kamdan-kam
    ICON   = eng zo'r, juda kamdan-kam
    """
    if ovr >= 121:
        return "ICON"
    if ovr >= 118:
        return "SPECIAL"
    if ovr >= 115:
        return "RARE"
    return "COMMON"


def _make_player(name, nation_code, club_name, position, ovr, age, rng):
    pace = rng.randint(ovr - 8, ovr + 6)
    shooting = rng.randint(ovr - 8, ovr + 6)
    passing = rng.randint(ovr - 8, ovr + 6)
    dribbling = rng.randint(ovr - 8, ovr + 6)
    defending = rng.randint(ovr - 12, ovr + 5)
    physical = rng.randint(ovr - 8, ovr + 6)

    diving = rng.randint(ovr - 6, ovr + 6)
    handling = rng.randint(ovr - 6, ovr + 6)
    kicking = rng.randint(ovr - 8, ovr + 5)
    reflexes = rng.randint(ovr - 6, ovr + 6)
    speed = rng.randint(ovr - 12, ovr + 2)
    positioning = rng.randint(ovr - 6, ovr + 6)

    attrs = {
        "pace": pace,
        "acceleration": max(1, pace - rng.randint(0, 3)),
        "sprint_speed": min(150, pace + rng.randint(0, 3)),
        "shooting": shooting,
        "finishing": shooting,
        "shot_power": min(150, shooting + rng.randint(0, 2)),
        "passing": passing,
        "vision": passing,
        "short_passing": passing,
        "dribbling": dribbling,
        "ball_control": dribbling,
        "defending": defending,
        "heading": defending,
        "standing_tackle": defending,
        "physical": physical,
        "stamina": physical,
        "strength": physical,
        "diving": diving,
        "gk_diving": diving,
        "handling": handling,
        "gk_handling": handling,
        "kicking": kicking,
        "gk_kicking": kicking,
        "reflexes": reflexes,
        "gk_reflexes": reflexes,
        "speed": speed,
        "positioning": positioning,
        "gk_positioning": positioning,
    }
    return {
        "name": name,
        "nation": nation_code,
        "club": club_name,
        "position": position,
        "ovr": ovr,
        "age": age,
        "card_type": _card_type_for(ovr),
        "attrs": attrs,
    }


def generate(seed=27):
    rng = random.Random(seed)
    clubs = _build_clubs(rng)
    club_names = [c for c, _ in clubs]

    players = []
    used_player_names = set()

    # TO'G'RILANGAN: faqat haqiqiy yulduzlar (10 davlat x 20 = 200 ta)
    # Random "Liam Silva #47" kabi nomalum futbolchilar OLIB TASHLANDI
    for idx, (code, _) in enumerate(NATIONS):
        default_club = club_names[idx % len(club_names)]
        for name, pos, ovr, age in STAR_PLAYERS.get(code, []):
            club = rng.choice(club_names) if rng.random() < 0.7 else default_club
            players.append(_make_player(name, code, club, pos, ovr, age, rng))
            used_player_names.add(name)

    return {
        "nations": [(code, name) for code, name in NATIONS],
        "leagues": [(lg, country) for lg, country in LEAGUES],
        "clubs": [(c, lg) for c, lg in clubs],
        "players": players,
    }
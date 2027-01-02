"""The games shown on /games.

To add one: put its files in static/games/<slug>/ (index.html, an icon, and optionally
manifest.webmanifest with its icons, so phones can install it), then add an entry here.
"tall" gives a game that is played upright a taller frame on phones. The puzzle games share
static/games/shared/ (music, coins, shop, daily challenge).
The first game in the list is shown first.
"""

GAMES = [
    {
        "slug": "pull-up-jumper",
        "icon": "icon.svg",
        "title": "Pull-Up Jumper",
        "tagline": "Pull back, let go, score",
        "description": "A basketball game with a moving hoop, a loud crowd and plenty to unlock.",
        "help": "Drag back, then let go to shoot. Three misses end the run, and a swish wins "
                "a ball back. Baskets earn coins for new balls, courts, trails and soundtracks.",
    },
    {
        "slug": "mini-sudoku",
        "icon": "icon.webp",
        "tall": True,
        "title": "Mini Sudoku",
        "tagline": "Quick 6x6 puzzles, no guessing",
        "description": "Small sudokus with lofi music, medals to beat and a new daily puzzle.",
        "help": "Fill every row, column and 2x3 block with the numbers 1 to 6. Every puzzle can be "
                "solved without guessing. Wins earn coins for new boards, numbers, tunes and hints.",
    },
    {
        "slug": "mahjongg-solitaire",
        "icon": "icon.webp",
        "tall": True,
        "title": "Mahjongg Solitaire",
        "tagline": "Match the tiles, clear the board",
        "description": "A calm matching game with lofi music, tile skins and a new daily board.",
        "help": "Match two tiles that are open on the left or right. Every board can be cleared. "
                "Wins earn coins for new tiles, symbols, tables, tunes and hints.",
    },
    {
        "slug": "five-tries",
        "icon": "icon.webp",
        "tall": True,
        "title": "Five Tries",
        "tagline": "Guess the hidden word",
        "description": "A word game with lofi music, medals, unlocks and a new daily word.",
        "help": "Green is the right letter in the right place, yellow is the right letter in the wrong "
                "place, and dark isn't in the word. Wins earn coins, and the daily word pays the most.",
    },
    {
        "slug": "quarter-turn",
        "icon": "icon.webp",
        "tall": True,
        "title": "Quarter Turn",
        "tagline": "Twist the cube, one turn at a time",
        "description": "Twisting cubes and a pyramid, from easy levels to a full solve against the clock.",
        "help": "Drag a row to turn it, and drag beside the puzzle to look around. Levels start one turn away "
                "from solved, so anyone can play. Wins earn coins for new stickers, rooms, tunes and hints.",
    },
    {
        "slug": "hex-mines",
        "icon": "icon.webp",
        "tall": True,
        "title": "Hex Mines",
        "tagline": "Minesweeper on hexagons",
        "description": "Clear the field by logic: easy, medium, hard, your own size, and a new daily field.",
        "help": "Tap to open a tile, and hold or right click to flag a mine. Each number is how many mines touch "
                "that tile. Wins earn coins for new tiles, mines, flags, fields, tunes and hints.",
    },
    {
        "slug": "shootaround",
        "icon": "icon.webp",
        "tall": True,
        "title": "Shootaround",
        "tagline": "An empty gym, a ball and a hoop",
        "description": "Dribble, shoot and dunk in a 3D gym, for practice or against a 60 second clock.",
        "help": "Hold to jump and let go at the top for a perfect shot. Run at the basket for a layup, or with turbo "
                "for a dunk. Works with touch, a keyboard or a game controller. Coins buy jerseys, shoes, balls and courts.",
    },
    {
        "slug": "pocket-cup",
        "icon": "icon.webp",
        "tall": True,
        "title": "Pocket Cup",
        "tagline": "Small football from an old phone",
        "description": "Quick 8-bit football with sixteen countries. Play one match, or win the championship: groups, knockouts and penalties.",
        "help": "Pass to the teammate you are facing, hold to shoot harder, and tackle to win the ball back. "
                "Works with touch, a keyboard or a game controller.",
    },
    {
        "slug": "lions-against-bots",
        "icon": "icon.webp",
        "tall": True,
        "title": "Lions Against Bots",
        "tagline": "Three friends, one kafana, a robot army",
        "description": "An arcade beat 'em up for one to three players, starting at Paradisos kod Mire.",
        "help": "Press 1, 2 or 3 to join at any moment, alone or together on one keyboard, or with a game controller. "
                "Hit robots to fill your ultimate, and visit Trovač for a drink. Works with touch too.",
    },
]


def get_game(slug):
    return next((game for game in GAMES if game["slug"] == slug), None)

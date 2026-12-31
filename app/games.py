"""The games shown on /games.

To add one: put its files in static/games/<slug>/ (index.html, icon.svg, and optionally
manifest.webmanifest with its icons, so phones can install it), then add an entry here.
The first game in the list is shown first.
"""

GAMES = [
    {
        "slug": "pull-up-jumper",
        "title": "Pull-Up Jumper",
        "tagline": "Pull back, let go, score",
        "description": "A basketball game with a moving hoop, a loud crowd and plenty to unlock.",
        "help": "Drag back, then let go to shoot. Three misses end the run, and a swish wins "
                "a ball back. Baskets earn coins for new balls, courts, trails and soundtracks.",
    },
]


def get_game(slug):
    return next((game for game in GAMES if game["slug"] == slug), None)

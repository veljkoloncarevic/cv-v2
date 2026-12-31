"""Public, server-rendered views. Everything here returns complete HTML on first
response so Googlebot never needs to execute JavaScript."""
import json
import os
import re

from flask import (
    Blueprint, Response, abort, current_app, render_template, send_from_directory,
    url_for,
)

from .db import (
    compute_age, get_page, get_page_content, get_pages, get_poem,
    get_poem_neighbours, get_profile, get_visible_poems, group_items,
    last_content_change, split_columns,
)
from .games import GAMES, get_game

bp = Blueprint("public", __name__)


def _jsonld_dumps(doc):
    """JSON for an inline <script> block.

    `json.dumps` leaves `<` alone, so a poem (or profile field) containing
    `</script>` could end the block early. Escaping `<` to \\u003c keeps the
    payload valid JSON for parsers and inert for the HTML tokenizer.
    """
    return json.dumps(doc, ensure_ascii=False, indent=None).replace("<", "\\u003c")


def _person_jsonld(profile, age, blocks, site_url):
    """Person + ScholarlyArticle structured data — this is the SEO win over the
    current static page."""
    person = {
        "@context": "https://schema.org",
        "@type": "Person",
        "name": profile["full_name"],
        "url": site_url,
        "jobTitle": profile["headline"],
        "description": (profile["bio"] or "").strip(),
    }
    if profile["photo_path"]:
        person["image"] = site_url + url_for("public.upload", filename=profile["photo_path"])
    if profile["email"]:
        person["email"] = f"mailto:{profile['email']}"
    if profile["location"]:
        person["address"] = {"@type": "PostalAddress", "addressLocality": profile["location"]}
    sameas = [u for u in (profile["github_url"], profile["linkedin_url"]) if u]
    if sameas:
        person["sameAs"] = sameas

    docs = [person]
    for block in blocks:
        if block["section"]["layout"] != "publications":
            continue
        for it in block["items"]:
            article = {
                "@context": "https://schema.org",
                "@type": "ScholarlyArticle",
                "headline": it["title"],
                "author": {"@type": "Person", "name": profile["full_name"]},
            }
            if it["link_url"]:
                article["url"] = it["link_url"]
            if it["group_label"]:
                article["isPartOf"] = {"@type": "PublicationEvent", "name": it["group_label"]}
            if it["date_text"]:
                article["datePublished"] = it["date_text"]
            docs.append(article)
    return _jsonld_dumps(docs)


def _norm_line(value):
    """Lowercase + collapse punctuation, so 'The Midnight Bride' == 'the midnight bride'."""
    return re.sub(r"\W+", " ", (value or "").lower()).strip()


def strip_poem_front_matter(text, title=""):
    """Drop a pasted-in title/byline at the top of the verse.

    Poems are often pasted with the title and a "Name | Year" line above the
    first stanza. Both already render from dedicated fields (the card title and
    the page heading/meta), so repeating them inside the body — or at the start
    of every card preview — is noise. Only a leading line that matches `title`
    is removed, plus an optional byline directly beneath it.
    """
    lines = (text or "").split("\n")
    title = str(title or "")
    if not title.strip():
        return text or ""

    start = 0
    while start < len(lines) and not lines[start].strip():
        start += 1
    if start == len(lines) or _norm_line(lines[start]) != _norm_line(title):
        return text or ""

    pos = start + 1
    while pos < len(lines) and not lines[pos].strip():
        pos += 1
    # "Veljko Lončarević | 2023" — the byline convention used on the old site.
    if pos < len(lines) and re.fullmatch(r"[^|]{2,60}\|\s*\d{4}", lines[pos].strip()):
        pos += 1
        while pos < len(lines) and not lines[pos].strip():
            pos += 1
    return "\n".join(lines[pos:])


def poem_excerpt(text, title="", length=200):
    """One tidy paragraph preview of a poem for the literature index cards.

    Verse keeps its line breaks in the database; a card needs a single block of
    text, so a pasted-in title/byline is dropped, whitespace collapses and the
    cut lands on a word boundary. Jinja still autoescapes the result — this only
    shapes plain text.
    """
    flat = " ".join(strip_poem_front_matter(text, title).split())
    if len(flat) <= length:
        return flat
    cut = flat[:length]
    if " " in cut:
        cut = cut.rsplit(" ", 1)[0]
    return cut.rstrip(" ,.;:—-–") + "…"


def _poem_jsonld(profile, poem, canonical, site_url):
    """CreativeWork for a single poem, authored by the profile's Person."""
    page_url = (site_url + url_for("public.page", slug=poem["page_slug"])).rstrip("/")
    doc = {
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        "name": poem["title"],
        "headline": poem["title"],
        "genre": "Poetry",
        "inLanguage": "en",
        "url": canonical,
        "author": {
            "@type": "Person",
            "name": profile["full_name"],
            "url": site_url,
        },
    }
    if page_url:
        doc["isPartOf"] = {
            "@type": "WebPage",
            "name": poem["page_title"],
            "url": page_url,
        }
    description = poem_excerpt(poem["description"], poem["title"], 160)
    if description:
        doc["description"] = description
    return _jsonld_dumps(doc)


def _render_page(page):
    profile = get_profile()
    if profile is None:
        abort(500, "Profile row missing — run `flask --app wsgi seed-db`.")

    blocks = get_page_content(page["id"])
    left, right, full = split_columns(blocks)
    site_url = current_app.config["SITE_URL"].rstrip("/")
    # A page that hosts poems renders single-column: the index is a grid of
    # cards and needs the full measure, not half of a resume-style split.
    single_column = any(b["section"]["layout"] == "poems" for b in blocks)

    return render_template(
        "public/page.html",
        page=page,
        profile=profile,
        age=compute_age(profile["birthdate"]),
        nav_pages=get_pages(),
        left=left,
        right=right,
        full=full,
        single_column=single_column,
        group_items=group_items,
        canonical=site_url + url_for("public.page", slug=page["slug"]).rstrip("/"),
        jsonld=_person_jsonld(profile, compute_age(profile["birthdate"]), blocks, site_url),
    )


@bp.route("/")
@bp.route("/<path:slug>")
def page(slug=""):
    slug = slug.strip("/")
    page_row = get_page(slug)
    if page_row is None:
        abort(404)
    return _render_page(page_row)


@bp.route("/poem/<int:item_id>")
def poem(item_id):
    """Reading page for one poem.

    The literature index only shows cards, so the verse gets a calm page of its
    own: a comfortable measure, the dedication, and previous/next links.
    """
    profile = get_profile()
    if profile is None:
        abort(500, "Profile row missing — run `flask --app wsgi seed-db`.")

    row = get_poem(item_id)
    if row is None:
        abort(404)

    prev_poem, next_poem = get_poem_neighbours(row)
    site_url = current_app.config["SITE_URL"].rstrip("/")
    canonical = site_url + url_for("public.poem", item_id=row["id"])
    description = poem_excerpt(row["description"], row["title"], 160) or (row["page_meta_description"] or "")
    # A subtitle used only as a byline ("By Veljko Lončarević") would repeat the
    # meta line, so it is shown only when it adds something (a real dedication).
    subtitle = (row["subtitle"] or "").strip()
    if subtitle.lower().startswith(f"by {profile['full_name']}".lower()):
        subtitle = ""

    return render_template(
        "public/poem.html",
        poem=row,
        prev_poem=prev_poem,
        next_poem=next_poem,
        profile=profile,
        nav_pages=get_pages(),
        active_page_id=row["page_id"],
        page_label=row["page_nav_label"] or row["page_title"],
        dedication=subtitle,
        description=description,
        canonical=canonical,
        jsonld=_poem_jsonld(profile, row, canonical, site_url),
    )


@bp.route("/games", strict_slashes=False)
def games():
    """The game picker. Games are listed in games.py."""
    profile = get_profile()
    if profile is None:
        abort(500, "Profile row missing — run `flask --app wsgi seed-db`.")

    names = ", ".join(game["title"] for game in GAMES)
    return render_template(
        "public/games.html",
        title=f"{profile['full_name']} | Games",
        description=f"Free browser games made by {profile['full_name']}: {names}.",
        games=GAMES,
        profile=profile,
        nav_pages=get_pages(),
        canonical=current_app.config["SITE_URL"].rstrip("/") + url_for("public.games"),
    )


@bp.route("/games/<slug>/")
def game(slug):
    """One game, shown in a frame."""
    chosen = get_game(slug)
    if chosen is None:
        abort(404)
    profile = get_profile()
    if profile is None:
        abort(500, "Profile row missing — run `flask --app wsgi seed-db`.")

    return render_template(
        "public/game.html",
        game=chosen,
        has_manifest=os.path.exists(os.path.join(_game_dir(slug), "manifest.webmanifest")),
        profile=profile,
        nav_pages=get_pages(),
        canonical=current_app.config["SITE_URL"].rstrip("/") + url_for("public.game", slug=slug),
    )


@bp.route("/games/<slug>/play/")
@bp.route("/games/<slug>/play/<path:filename>")
def play_game(slug, filename="index.html"):
    """The game's own files. Phones install the game from here, so it needs to sit
    under /games/<slug>/, the scope in its web app manifest."""
    if get_game(slug) is None:
        abort(404)
    mimetype = "application/manifest+json" if filename.endswith(".webmanifest") else None
    return send_from_directory(_game_dir(slug), filename, mimetype=mimetype)


def _game_dir(slug):
    return os.path.join(current_app.static_folder, "games", slug)


@bp.route("/uploads/<path:filename>")
def upload(filename):
    return send_from_directory(
        current_app.config["UPLOAD_DIR"], filename, max_age=60 * 60 * 24 * 30
    )


# Browsers and mobile OSes probe these paths on their own for tabs, home-screen
# shortcuts and bookmarks; serving them here means every page has the site icon
# even when the page's <link rel="icon"> is not parsed.
@bp.route("/favicon.ico")
def favicon():
    return send_from_directory(
        os.path.join(current_app.static_folder, "icons"),
        "favicon.ico",
        mimetype="image/x-icon",
        max_age=60 * 60 * 24 * 30,
    )


@bp.route("/apple-touch-icon.png")
@bp.route("/apple-touch-icon-precomposed.png")
def apple_touch_icon():
    return send_from_directory(
        os.path.join(current_app.static_folder, "icons"),
        "apple-touch-icon.png",
        mimetype="image/png",
        max_age=60 * 60 * 24 * 30,
    )


@bp.route("/robots.txt")
def robots():
    site_url = current_app.config["SITE_URL"].rstrip("/")
    body = (
        "User-agent: *\n"
        "Allow: /\n"
        "Disallow: /admin\n"
        f"Sitemap: {site_url}/sitemap.xml\n"
    )
    return Response(body, mimetype="text/plain")


@bp.route("/sitemap.xml")
def sitemap():
    site_url = current_app.config["SITE_URL"].rstrip("/")
    lastmod = (last_content_change() or "")[:10]
    urls = []
    for p in get_pages():
        loc = site_url + url_for("public.page", slug=p["slug"])
        loc = loc.rstrip("/") or site_url
        urls.append(
            "  <url>\n"
            f"    <loc>{loc}</loc>\n"
            f"    <lastmod>{lastmod}</lastmod>\n"
            f"    <priority>{'1.0' if not p['slug'] else '0.8'}</priority>\n"
            "  </url>"
        )
    game_urls = [url_for("public.games")] + [url_for("public.game", slug=g["slug"]) for g in GAMES]
    for path in game_urls:
        urls.append(
            "  <url>\n"
            f"    <loc>{site_url}{path}</loc>\n"
            "    <priority>0.6</priority>\n"
            "  </url>"
        )
    for p in get_visible_poems():
        loc = site_url + url_for("public.poem", item_id=p["id"])
        urls.append(
            "  <url>\n"
            f"    <loc>{loc}</loc>\n"
            f"    <lastmod>{lastmod}</lastmod>\n"
            "    <priority>0.6</priority>\n"
            "  </url>"
        )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(urls)
        + "\n</urlset>\n"
    )
    return Response(xml, mimetype="application/xml")


@bp.app_errorhandler(404)
def not_found(e):
    return render_template("public/404.html", nav_pages=get_pages()), 404

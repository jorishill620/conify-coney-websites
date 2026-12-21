#!/usr/bin/env python3
"""
Conify — page assembler.

Every page body lives once in _src/. The shared header, footer and the product
renders live once in _partials/. This script stamps them together into the
deployable .html files in the site root.

    python3 _partials/build.py

No dependencies. The output is ordinary static HTML.

A page source in _src/ starts with a metadata block:

    <!--meta
    title: KNIME · Conify
    desc:  One sentence for search results and link previews.
    slug:  knime
    nav:   technologie     # which top-level nav item is "current"
    -->
    <main id="main"> ... </main>

Inside a page (or inside a partial) you can include another partial:

    <!--#include renders/knime.html-->
    <!--#include cta.html-->

Includes are resolved recursively, relative to _partials/.
"""

import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PARTIALS = os.path.join(ROOT, "_partials")
SRC = os.path.join(ROOT, "_src")

SITE = "https://www.conify.nl"

PAGE = """<!doctype html>
<html lang="nl" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
{robots}<link rel="canonical" href="{canonical}">
<meta name="theme-color" content="#ffffff">
<meta property="og:type" content="website">
<meta property="og:locale" content="nl_NL">
<meta property="og:site_name" content="Conify">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{canonical}">
<link rel="icon" href="assets/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="assets/icons/icon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="assets/icons/icon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600;700&family=Roboto+Mono:wght@500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/conify.css?v={assets}">
<script>document.documentElement.classList.replace('no-js','js')</script>
</head>
<body class="{body_class}">
<a class="skip-link" href="#main">Naar de inhoud</a>

<!-- HEADER: generated from _partials/header.html — do not edit here -->
{header}

{main}

<!-- FOOTER: generated from _partials/footer.html — do not edit here -->
{footer}

<script src="js/conify.js?v={assets}"></script>
<script src="js/viz.js?v={assets}"></script>
</body>
</html>
"""

def asset_version():
    """Newest timestamp of css/js, so a local preview never serves a stale file.
    WordPress ignores this: the plugin enqueues its own versioned URLs."""
    files = [os.path.join(ROOT, "css", "conify.css"),
             os.path.join(ROOT, "js", "conify.js"),
             os.path.join(ROOT, "js", "viz.js")]
    return str(int(max(os.path.getmtime(f) for f in files if os.path.exists(f))))


META_RE = re.compile(r"^<!--meta\s*(.*?)-->\s*", re.S)
# <!--#include path-->, optionally with values: <!--#include included.html product="KNIME"-->
# Each key="value" fills {{key}} inside the partial.
INCLUDE_RE = re.compile(r'<!--#include\s+([\w./-]+)((?:\s+[\w-]+="[^"]*")*)\s*-->')
PARAM_RE = re.compile(r'([\w-]+)="([^"]*)"')
NOTES_RE = re.compile(r"<!--notes\s*(.*?)-->", re.S)


def crumbs_html(spec):
    """meta  crumbs: Technologie=technologie.html > KNIME
    renders the apple.com-style breadcrumb at the top of the footer."""
    if not spec:
        return ""
    parts = ['<a href="index.html" aria-label="Conify"><img src="assets/icons/conify-icon.png" alt="" width="16" height="16"></a>']
    for item in [p.strip() for p in spec.split(">")]:
        parts.append('<i class="sep" aria-hidden="true"></i>')
        if "=" in item:
            label, href = item.split("=", 1)
            parts.append('<a href="%s">%s</a>' % (href.strip(), label.strip()))
        else:
            parts.append("<span>%s</span>" % item)
    return '<nav class="gf__crumbs" aria-label="Kruimelpad">%s</nav>' % "".join(parts)


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def expand(text, depth=0):
    if depth > 8:
        raise SystemExit("include nesting too deep")

    def sub(m):
        path = os.path.join(PARTIALS, m.group(1))
        if not os.path.exists(path):
            raise SystemExit("missing include: " + m.group(1))
        body = read(path).strip()
        for key, value in PARAM_RE.findall(m.group(2) or ""):
            body = body.replace("{{%s}}" % key, value)
        return expand(body, depth + 1)

    return INCLUDE_RE.sub(sub, text)


def parse(path):
    raw = read(path)
    m = META_RE.match(raw)
    if not m:
        raise SystemExit("missing <!--meta ... --> block in " + path)
    meta = {}
    for line in m.group(1).strip().splitlines():
        line = line.split(" #")[0]
        if ":" not in line:
            continue
        k, v = line.split(":", 1)
        meta[k.strip()] = v.strip()
    return meta, raw[m.end():].strip()


def mark_current(header, slug, nav):
    """aria-current on the link to this page, and a data-current flag on the
    top-level nav item the page belongs to."""
    if slug != "index":
        header = header.replace(
            'href="%s.html"' % slug,
            'href="%s.html" aria-current="page"' % slug,
        )
    if nav:
        header = header.replace(
            'data-nav="%s"' % nav,
            'data-nav="%s" data-current' % nav,
        )
    return header


# --- Which version of the site do we build? --------------------------------
# V1 is what goes live. Work that is finished but held back stays in _src,
# wrapped in a marker, so nothing is lost and switching it on is one line here:
#
#   <!--since:1.1 hero-film--> ... <!--/since:1.1-->    built from 1.1 onwards
#   <!--until:1.1 hero-plain--> ... <!--/until:1.1-->   built before 1.1
#
# A whole page can be held back the same way, with "since: 1.1" in its meta
# block. It stays in _src and simply is not built, so it reaches neither the
# static site nor the WordPress plugin until the version is raised.
#
# Raise VERSION to (1, 1) and every "since:1.1" block joins the site while the
# "until:1.1" stand-ins drop out. BACKLOG.md says what is parked and why.
VERSION = (1, 0)

SINCE_RE = re.compile(r"[ \t]*<!--since:([\d.]+)[^>]*-->(.*?)<!--/since:\1-->[ \t]*\n?", re.S)
UNTIL_RE = re.compile(r"[ \t]*<!--until:([\d.]+)[^>]*-->(.*?)<!--/until:\1-->[ \t]*\n?", re.S)


def _ver(text):
    return tuple(int(part) for part in text.split("."))


def apply_version(text):
    """Leave out what this version does not ship yet (and its stand-ins)."""
    text = SINCE_RE.sub(lambda m: m.group(2) if VERSION >= _ver(m.group(1)) else "", text)
    text = UNTIL_RE.sub(lambda m: m.group(2) if VERSION < _ver(m.group(1)) else "", text)
    return text


STYLE_RE = re.compile(r"<style>.*?</style>", re.S)


def dedupe_styles(html):
    """Each product window and each delivered visual carries its own <style>.
    A page shows up to eight windows, so the same block would be emitted eight
    times. Keep the first of each; the rest are byte-identical."""
    seen = set()

    def once(m):
        block = m.group(0)
        if block in seen:
            return ""
        seen.add(block)
        return block
    return STYLE_RE.sub(once, html)


TILE_RE = re.compile(r"<!--tile:([\w-]+)-->(.*?)<!--/tile:\1-->", re.S)
FEATURED_KEYS = ("knime", "diligent", "acl", "process", "evidant", "3rdrisk", "policy")


def apply_featured(main, key):
    """Homepage "Featured product" slot.

    meta  featured: evidant   (or knime, diligent, acl, process; empty = off)

    <!--#featured--> becomes _partials/featured/<key>.html, and the product's
    regular tile (wrapped in <!--tile:key--> … <!--/tile:key-->) is left out,
    so a product never appears twice on the page."""
    key = key.strip().lower()
    if key and key not in FEATURED_KEYS:
        raise SystemExit("unknown featured product: %s (use one of %s)" % (key, ", ".join(FEATURED_KEYS)))
    main = TILE_RE.sub(lambda m: "" if m.group(1) == key else m.group(2), main)
    return main.replace("<!--#featured-->", "<!--#include featured/%s.html-->" % key if key else "")


def check_collisions():
    """A delivered component that uses a class the site already styles gets the
    site's rule applied to it. That is how the Diligent window's module cards
    ended up 620px tall: the site's .tile reached inside. The converter renames
    them, so this only has to shout when a new delivery slips one past.

    The site's own partials legitimately use site classes, so they are listed."""
    import sys
    sys.path.insert(0, PARTIALS)
    try:
        from _collide import site_classes
    except ImportError:
        return
    OURS = {"policy", "desk-3rdrisk", "desk-data", "desk-room", "diligent-riskmap"}
    ALLOWED = {"device", "device__screen", "viz-embed"}
    known = site_classes()
    for folder in ("renders", "viz"):
        for f in sorted(os.listdir(os.path.join(PARTIALS, folder))):
            if not f.endswith(".html") or f[:-5] in OURS:
                continue
            body = read(os.path.join(PARTIALS, folder, f))
            body = body[body.index("</style>"):] if "</style>" in body else body
            used = set()
            for attr in re.findall(r'class="([^"]+)"', body):
                used.update(attr.split())
            hits = sorted((used & known) - ALLOWED)
            if hits:
                print("WARNING %s/%s uses classes the site also styles: %s"
                      % (folder, f, ", ".join(hits)))


def build():
    header = expand(read(os.path.join(PARTIALS, "header.html")).strip())
    footer = expand(read(os.path.join(PARTIALS, "footer.html")).strip())

    names = sorted(f for f in os.listdir(SRC) if f.endswith(".html"))
    held = []
    for name in names:
        meta, main = parse(os.path.join(SRC, name))
        if meta.get("since") and VERSION < _ver(meta["since"]):
            held.append("%s (from %s)" % (name, meta["since"]))
            stale = os.path.join(ROOT, (meta.get("slug") or os.path.splitext(name)[0]) + ".html")
            if os.path.exists(stale):
                os.remove(stale)          # never leave a held-back page in the deploy
            continue
        main = apply_version(main)
        slug = meta.get("slug") or os.path.splitext(name)[0]
        canonical = SITE + "/" if slug == "index" else "%s/%s" % (SITE, meta.get("url") or slug)

        notes = ""
        m = NOTES_RE.search(main)
        if m:
            notes = '<div class="gf__notes">%s</div>' % m.group(1).strip()
            main = main[:m.start()] + main[m.end():]

        main = apply_featured(main, meta.get("featured", ""))
        page_footer = footer.replace("{notes}", notes).replace("{crumbs}", crumbs_html(meta.get("crumbs", "")))
        html = PAGE.format(
            assets=asset_version(),
            title=meta["title"],
            desc=meta["desc"],
            robots='<meta name="robots" content="%s">\n' % meta["robots"] if meta.get("robots") else "",
            canonical=canonical,
            body_class=meta.get("body", "page"),
            header=mark_current(header, slug, meta.get("nav", "")),
            footer=page_footer,
            main=dedupe_styles(expand(main)),
        )
        out = os.path.join(ROOT, slug + ".html")
        with open(out, "w", encoding="utf-8") as f:
            f.write(html)
        print("built %-36s %7d bytes" % (slug + ".html", len(html)))

    check_collisions()

    for name in held:
        print("held back for a later version:         %s" % name)


if __name__ == "__main__":
    build()

#!/usr/bin/env python3
"""
Coney Solutions — page assembler.

Plain static HTML with one shared header and footer. The header and footer
live once in _partials/; every page body lives once in _src/. Running this
script stamps them together into the deployable .html files in the site root.

    python3 _partials/build.py

No dependencies. The output is ordinary HTML that hosts anywhere; this script
only removes the need to hand-copy the header into eleven files.

A page source in _src/ starts with a metadata block:

    <!--meta
    title: Services · Coney Solutions
    desc:  One sentence for search results and link previews.
    slug:  services
    theme: dark          # body theme before the first section takes over
    -->
    <main id="main"> ... </main>
"""

import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PARTIALS = os.path.join(ROOT, "_partials")
SRC = os.path.join(ROOT, "_src")

SITE = "https://www.coneysolutions.nl"

THEME_COLOR = {
    "dark": "#0d1226",
    "navy": "#212c56",
    "mist": "#f4f6fb",
    "light": "#ffffff",
}

PAGE = """<!doctype html>
<html lang="nl" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{canonical}">
<meta name="theme-color" content="{theme_color}">
<meta property="og:type" content="website">
<meta property="og:locale" content="nl_NL">
<meta property="og:site_name" content="Coney Solutions">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{canonical}">
<link rel="icon" href="assets/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="assets/icons/favicon-32x32.png" sizes="32x32">
<link rel="apple-touch-icon" href="assets/icons/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800;900&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/coney.css">
</head>
<body data-theme="{theme}">
<div class="site-bg" aria-hidden="true"></div>
<div class="scroll-progress" aria-hidden="true"></div>
<a class="skip-link" href="#main">Naar de inhoud</a>

<!-- HEADER: generated from _partials/header.html — do not edit here -->
{header}

{main}

<!-- FOOTER: generated from _partials/footer.html — do not edit here -->
{footer}

<script src="js/lenis.min.js"></script>
<script src="js/coney.js"></script>
</body>
</html>
"""

META_RE = re.compile(r"^<!--meta\s*(.*?)-->\s*", re.S)


def parse(path):
    raw = open(path, encoding="utf-8").read()
    m = META_RE.match(raw)
    if not m:
        raise SystemExit("missing <!--meta ... --> block in " + path)
    meta = {}
    for line in m.group(1).strip().splitlines():
        line = line.split("#")[0].strip() if line.strip().startswith("#") else line
        if not line.strip() or ":" not in line:
            continue
        k, v = line.split(":", 1)
        meta[k.strip()] = v.strip()
    return meta, raw[m.end():].strip()


def mark_current(header, slug):
    """Give the current page's nav links aria-current so screen readers and
    the stylesheet can both tell where the visitor is."""
    if slug == "index":
        return header
    return header.replace(
        'href="%s.html"' % slug,
        'href="%s.html" aria-current="page"' % slug,
    )


def build():
    header = open(os.path.join(PARTIALS, "header.html"), encoding="utf-8").read().strip()
    footer = open(os.path.join(PARTIALS, "footer.html"), encoding="utf-8").read().strip()

    names = sorted(f for f in os.listdir(SRC) if f.endswith(".html"))
    if not names:
        raise SystemExit("no page sources found in _src/")

    for name in names:
        meta, main = parse(os.path.join(SRC, name))
        slug = meta.get("slug") or os.path.splitext(name)[0]
        theme = meta.get("theme", "dark")
        canonical = SITE + "/" if slug == "index" else "%s/%s" % (SITE, slug)
        html = PAGE.format(
            title=meta["title"],
            desc=meta["desc"],
            canonical=canonical,
            theme=theme,
            theme_color=THEME_COLOR.get(theme, "#0d1226"),
            header=mark_current(header, slug),
            footer=footer,
            main=main,
        )
        out = os.path.join(ROOT, slug + ".html")
        open(out, "w", encoding="utf-8").write(html)
        print("built %-44s %6d bytes" % (slug + ".html", len(html)))


if __name__ == "__main__":
    build()

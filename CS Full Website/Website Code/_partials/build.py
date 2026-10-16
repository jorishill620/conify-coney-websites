#!/usr/bin/env python3
"""
Coney Solutions — page assembler.

Every page body lives once in _src/. The shared header, footer, renders and
visuals live once in _partials/. This script stamps them together into the
deployable .html files in the site root, writes sitemap.xml and checks every
internal link (page and #anchor) before it finishes.

    python3 _partials/build.py

No dependencies. The output is ordinary static HTML.

A page source in _src/ starts with a metadata block:

    <!--meta
    title:  Data-analyse · Coney Solutions
    desc:   One sentence for search results and link previews.
    slug:   data-analyse
    nav:    diensten        # which top-level nav item is "current"
    body:   page has-ln s-analytics
    crumbs: Diensten=diensten.html > Data-analyse
    featured: scan          # homepage only
    noindex: yes            # keep out of sitemap.xml (404, thank-you pages)
    base:   /               # adds <base href="/">: for pages served at any path (404)
    -->
    <main id="main"> ... </main>

Inside a page (or inside a partial) you can include another partial:

    <!--#include renders/analytics.html-->
    <!--#include samenwerken.html service="data-analyse" training="data-analyse"-->

Each key="value" fills {{key}} inside the partial. Includes are resolved
recursively, relative to _partials/. HTML comments are stripped from the
page body in the output (they stay in the sources), except the <!--wp:…-->
markers that _partials/wordpress.py turns into WordPress code.
"""

import datetime
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PARTIALS = os.path.join(ROOT, "_partials")
SRC = os.path.join(ROOT, "_src")

SITE = "https://www.coneysolutions.nl"

PAGE = """<!doctype html>
<html lang="nl" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{canonical}">{robots}{base}
<meta name="theme-color" content="#ffffff">
<meta property="og:type" content="website">
<meta property="og:locale" content="nl_NL">
<meta property="og:site_name" content="Coney Solutions">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{canonical}">
<link rel="icon" href="assets/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="assets/icons/icon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="assets/icons/icon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/coney.css?v={assets}">
<script>document.documentElement.classList.replace('no-js','js')</script>
</head>
<body class="{body_class}">
<a class="skip-link" href="#main">Naar de inhoud</a>

<!-- HEADER: generated from _partials/header.html — do not edit here -->
{header}

{main}

<!-- FOOTER: generated from _partials/footer.html — do not edit here -->
{footer}

<script src="js/coney.js?v={assets}"></script>
<script src="js/viz.js?v={assets}"></script>
</body>
</html>
"""

def asset_version():
    """Newest timestamp of the css/js, so a local preview never serves a stale
    file. WordPress ignores it: the plugin enqueues its own versioned URLs."""
    files = [os.path.join(ROOT, "css", "coney.css"),
             os.path.join(ROOT, "js", "coney.js"),
             os.path.join(ROOT, "js", "viz.js")]
    return str(int(max(os.path.getmtime(f) for f in files if os.path.exists(f))))


META_RE = re.compile(r"^<!--meta\s*(.*?)-->\s*", re.S)
# <!--#include path-->, optionally with values: <!--#include samenwerken.html service="data-analyse"-->
INCLUDE_RE = re.compile(r'<!--#include\s+([\w./-]+)((?:\s+[\w-]+="[^"]*")*)\s*-->')
PARAM_RE = re.compile(r'([\w-]+)="([^"]*)"')
NOTES_RE = re.compile(r"<!--notes\s*(.*?)-->", re.S)
COMMENT_RE = re.compile(r"\n?[ \t]*<!--(?!\[|/?wp:).*?-->", re.S)   # <!--wp:…--> markers stay (WordPress build)


def crumbs_html(spec):
    """meta  crumbs: Diensten=diensten.html > Data-analyse
    renders the apple.com-style breadcrumb at the top of the footer."""
    if not spec:
        return ""
    parts = ['<a href="index.html" aria-label="Coney Solutions"><img src="assets/icons/coney-icon.png" alt="" width="19" height="12"></a>']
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
        header = header.replace('href="%s.html"' % slug, 'href="%s.html" aria-current="page"' % slug)
    if nav:
        header = header.replace('data-nav="%s"' % nav, 'data-nav="%s" data-current' % nav)
    return header


TILE_RE = re.compile(r"<!--tile:([\w-]+)-->(.*?)<!--/tile:\1-->", re.S)
FEATURED_KEYS = ("scan", "workshop", "analytics", "process", "grc")


def apply_featured(main, key):
    """Homepage "Uitgelicht" slot.

    meta  featured: scan   (or workshop, analytics, process, grc; empty = off)

    <!--#featured--> becomes _partials/featured/<key>.html, and the regular
    tile for the same subject (wrapped in <!--tile:key--> … <!--/tile:key-->)
    is left out, so nothing appears twice on the page."""
    key = key.strip().lower()
    if key and key not in FEATURED_KEYS:
        raise SystemExit("unknown featured item: %s (use one of %s)" % (key, ", ".join(FEATURED_KEYS)))
    main = TILE_RE.sub(lambda m: "" if m.group(1) == key else m.group(2), main)
    return main.replace("<!--#featured-->", "<!--#include featured/%s.html-->" % key if key else "")


def strip_comments(html):
    """Drop HTML comments from the output, but never inside <script> blocks."""
    parts = re.split(r"(<script\b.*?</script>)", html, flags=re.S)
    return "".join(p if p.startswith("<script") else COMMENT_RE.sub("", p) for p in parts)


def check_links(pages):
    """Every href="x.html#y" must point at a built page, and #y must exist there
    (as an id, or as a tab's data-hash, which coney.js opens from the URL)."""
    ids = {slug: set(re.findall(r'\b(?:id|data-hash)="([^"]+)"', html)) for slug, html in pages.items()}
    problems = []
    for slug, html in pages.items():
        for target, anchor in re.findall(r'href="(?:([\w-]+)\.html)?(?:#([\w-]+))?"', html):
            if not target and not anchor:
                continue
            page = target or slug
            if page not in pages:
                problems.append("%s.html → %s.html (page does not exist)" % (slug, page))
            elif anchor and anchor not in ids[page] and anchor != "main":
                problems.append("%s.html → %s.html#%s (anchor not found)" % (slug, page, anchor))
    return sorted(set(problems))


def build():
    header = expand(read(os.path.join(PARTIALS, "header.html")).strip())
    footer = expand(read(os.path.join(PARTIALS, "footer.html")).strip())

    built, sitemap = {}, []
    names = sorted(f for f in os.listdir(SRC) if f.endswith(".html"))
    for name in names:
        meta, main = parse(os.path.join(SRC, name))
        slug = meta.get("slug") or os.path.splitext(name)[0]
        canonical = SITE + "/" if slug == "index" else "%s/%s" % (SITE, slug)
        noindex = meta.get("noindex", "").lower() in ("yes", "ja", "true")

        notes = ""
        m = NOTES_RE.search(main)
        if m:
            notes = '<div class="gf__notes">%s</div>' % m.group(1).strip()
            main = main[:m.start()] + main[m.end():]

        main = apply_featured(main, meta.get("featured", ""))
        page_footer = footer.replace("{notes}", notes).replace("{crumbs}", crumbs_html(meta.get("crumbs", "")))
        body = strip_comments(expand(main))
        html = PAGE.format(
            assets=asset_version(),
            title=meta["title"],
            desc=meta["desc"],
            canonical=canonical,
            robots='\n<meta name="robots" content="noindex">' if noindex else "",
            base='\n<base href="%s">' % meta["base"] if meta.get("base") else "",
            body_class=meta.get("body", "page"),
            header=strip_comments(mark_current(header, slug, meta.get("nav", ""))),
            footer=strip_comments(page_footer),
            main=body,
        )
        left = re.findall(r"\{\{[\w-]+\}\}", html)
        if left:
            raise SystemExit("%s: unfilled placeholder(s) %s" % (name, ", ".join(sorted(set(left)))))
        out = os.path.join(ROOT, slug + ".html")
        with open(out, "w", encoding="utf-8") as f:
            f.write(html)
        built[slug] = html
        if not noindex:
            sitemap.append((0 if slug == "index" else 1, canonical))
        print("built %-30s %7d bytes" % (slug + ".html", len(html)))

    today = datetime.date.today().isoformat()
    urls = "".join("  <url><loc>%s</loc><lastmod>%s</lastmod></url>\n" % (u, today) for _, u in sorted(sitemap))
    with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n'
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n%s</urlset>\n' % urls)
    print("sitemap.xml: %d pages" % len(sitemap))

    problems = check_links(built)
    if problems:
        print("\nBroken internal links:\n  " + "\n  ".join(problems))
        sys.exit(1)
    print("links: all internal links and anchors resolve")


if __name__ == "__main__":
    build()

#!/usr/bin/env python3
"""
Turns the static site into a WordPress plugin, "Conify Site", that adds the new
design as page templates plus a setup screen (admin menu → Conify Site). The
static site stays the single source: change it, run this, upload the zip.

    python3 _partials/wordpress.py

Output (next to "Website Code"):
    WordPress/conify-site/        the plugin, readable
    WordPress/conify-site.zip     upload this: Plugins → Add New → Upload Plugin

Plugin sources (PHP that is not generated) live in _partials/wordpress/.
Generated here: templates/<language>/*.php (one per page) and includes/data.php
(templates, pages, SEO texts, redirects, form slots).

Languages: LANGUAGES maps a language code to the folder with its built pages.
Dutch is the site root. To add English later, build the English pages into
Website Code/en/ and add "en": "en" below; WPML or Polylang then decides which
language a visitor sees, and the plugin picks templates/en/ (Dutch as fallback).
"""
import csv, html as htmllib, os, re, shutil, subprocess, sys, time, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)                                   # Website Code
SOURCES = os.path.join(HERE, "wordpress")                      # PHP sources
OUT_ROOT = os.path.join(os.path.dirname(SITE), "WordPress")    # C Full Website/WordPress
PLUGIN = "conify-site"
OUT = os.path.join(OUT_ROOT, PLUGIN)

LANGUAGES = {"nl": ""}          # language → folder of built pages inside Website Code

# Every page of the new design:
#   template name in WordPress, the slug it lives at, the title if it has to be
#   created, existing pages to reuse (old slugs), and extra slugs links may fall
#   back to before the setup screen has connected the pages.
# Existing conify.nl slugs are kept, so URLs (and Google rankings) stay the same.
PAGES = {
    "index": ("Conify – Homepage", "home", "Home", [], []),       # reuses the current front page
    "technologie": ("Conify – Technologie", "technologie", "Technologie", [], []),
    "knime": ("Conify – Knime", "knime", "Knime", [], []),
    "diligent": ("Conify – Diligent One", "diligent-one-grc", "Diligent One", ["diligent"], []),
    "acl-analytics": ("Conify – ACL Analytics", "acl-analytics", "ACL Analytics", [], []),
    "process-science": ("Conify – Process Science", "process-science", "Process Science", [], []),
    "evidant": ("Conify – Evidant", "evidant", "Evidant", [], []),
    "3rdrisk": ("Conify – 3rdRisk", "3rdrisk", "3rdRisk", [], []),
    "acl-ai-studio": ("Conify – ACL AI Studio", "acl-ai-studio", "ACL AI Studio", [], []),
    "policy-manager": ("Conify – Policy Manager", "policy-manager", "Policy Manager", [], []),
    "implementatie": ("Conify – Implementatie", "implementatie", "Implementatie", [], []),
    "training": ("Conify – Training", "training", "Training", [], ["conify-academy"]),
    "use-cases": ("Conify – Use cases", "use-cases", "Use cases", [], []),
    "over-ons": ("Conify – Over ons", "over-ons", "Over ons", [], []),
    "contact": ("Conify – Contact", "contact", "Contact", [], []),
    "vind-een-match": ("Conify – Vind een match", "vind-een-match", "Vind een match voor mij", [], []),
    "maak-een-afspraak": ("Conify – Maak een afspraak", "maak-een-afspraak", "Maak een afspraak", [], []),
    "event": ("Conify – Event", "270317", "Event", [], []),
}

# Pages that are reachable by address only: no links anywhere, noindex, and kept out of the
# WordPress sitemap. Add the key here (and drop the links) to hide a page.
HIDDEN = ["acl-ai-studio", "event"]   # event: filler copy, hidden until the real event is announced

# Old pages the new design merged into another page: old slug → (page, #anchor).
# Switched on with the "Redirects" checkbox on the setup screen.
REDIRECTS = {
    "conify-academy": ("training", ""),
    "ons-team": ("over-ons", ""),
    "vacatures": ("over-ons", "#vacatures"),
    "hoe-wij-werken": ("over-ons", "#werkwijze"),
    "nieuwsbrief": ("contact", "#nieuwsbrief"),
    # The three Diligent domain pages were dropped: too much to navigate.
    # Their content lives on in the "Vier domeinen" section of the Diligent page.
    "audit-control-management": ("diligent", "#oplossingen"),
    "compliance-ethics": ("diligent", "#oplossingen"),
    "risk-security-management": ("diligent", "#oplossingen"),
}

# Templates that are not tied to one page. The text page shows the title and text of
# whatever WordPress page uses it (privacy, legal, thank-you pages).
GENERIC = {
    "tekstpagina": "Conify – Tekstpagina",
}

# Phase 3: every old address with its fate, one line each. Edit the spreadsheet,
# rebuild. Action "redirect" → Target (page#anchor, "index" = homepage);
# "keep (text page)" → the page gets the Tekstpagina template.
REDIRECT_LIST = os.path.join(HERE, "redirects.csv")

# Form slots (<!--wp:form name--> … <!--/wp:form--> in the static pages).
FORMS = {
    "contact": {
        "label": "Contact form (Contact page)",
        "hint": "The form under \u201cLaten we kennismaken\u201d: company, name, e-mail, "
                "phone, message.",
    },
    "newsletter": {
        "label": "Newsletter sign-up (Contact page)",
        "hint": "The design shows one e-mail field and a button, so pick a form that asks "
                "for an e-mail address only \u2014 not the full contact form.",
    },
}

FONTS = ("https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700"
         "&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500"
         "&family=Inter:wght@400;500;600;700&family=Roboto+Mono:wght@500&display=swap")

PHP = shutil.which("php") or "/opt/homebrew/bin/php"


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def php_str(s):
    return "'" + str(s).replace("\\", "\\\\").replace("'", "\\'") + "'"


def php_value(value, depth=2):
    """Python data → PHP array literal."""
    pad = "\t" * depth
    if isinstance(value, dict):
        if not value:
            return "array()"
        rows = ",\n".join("%s%s => %s" % (pad, php_str(k), php_value(v, depth + 1)) for k, v in value.items())
        return "array(\n%s,\n%s)" % (rows, "\t" * (depth - 1))
    if isinstance(value, (list, tuple)):
        return "array( %s )" % ", ".join(php_value(v, depth + 1) for v in value) if value else "array()"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, int):
        return str(value)
    return php_str(value)


def template_file(key):
    return {"index": "home.php", "404": "404.php"}.get(key, key + ".php")


def convert(path, label):
    """A built page → PHP template. Returns (php, uses_viz, form_slots, title, description)."""
    page = read(path)
    title = htmllib.unescape(re.search(r"<title>(.*?)</title>", page, re.S).group(1)).strip()
    desc_m = re.search(r'<meta name="description" content="([^"]*)"', page)
    description = htmllib.unescape(desc_m.group(1)) if desc_m else ""

    m = re.search(r"<body([^>]*)>(.*)</body>", page, re.S)
    cls = re.search(r'class="([^"]*)"', m.group(1))
    body_class, body = (cls.group(1) if cls else ""), m.group(2)

    uses_viz = 'src="js/viz.js' in body and "data-viz=" in body   # the local build adds ?v=…
    body = re.sub(r'\s*<script src="js/[\w.-]+(\?v=\d+)?"></script>', "", body)
    if "<?" in body:
        raise SystemExit("%s contains '<?', which PHP would read as code" % path)

    # Form slots → the Gravity Form chosen on the setup screen.
    slots = []

    def form(m):
        slots.append(m.group(1))
        return "<?php echo conify_site_form( %s ); ?>" % php_str(m.group(1))
    body = re.sub(r"<!--wp:form ([\w-]+)-->.*?<!--/wp:form-->", form, body, flags=re.S)

    # Text page: title and text come from the WordPress page.
    body = re.sub(r"<!--wp:title-->.*?<!--/wp:title-->(<span class=\"yellow-dot\">\.</span>)?",
                  "<?php conify_site_page_title(); ?>", body, flags=re.S)
    body = re.sub(r"<!--wp:content-->.*?<!--/wp:content-->", "<?php conify_site_page_content(); ?>", body, flags=re.S)

    # Links between pages → WordPress permalinks, resolved when the page loads.
    body = re.sub(r'href="([\w-]+)\.html(#[\w-]+)?"',
                  lambda m: 'href="<?php echo esc_url( conify_site_url( %s ) ); ?>%s"' % (php_str(m.group(1)), m.group(2) or ""),
                  body)
    # Absolute links to the current site → this WordPress (staging stays on staging).
    body = re.sub(r'href="https://www\.conify\.nl/([^"]*)"',
                  lambda m: 'href="<?php echo esc_url( home_url( %s ) ); ?>"' % php_str("/" + m.group(1)), body)
    # Images, icons and any data-* attribute that points at a file (the KNIME
    # demo passes its sprite that way) → the plugin's assets folder.
    body = re.sub(r'([\w-]+)="assets/([^"]+)"',
                  lambda m: '%s="<?php echo esc_url( conify_site_asset( %s ) ); ?>"' % (m.group(1), php_str(m.group(2))), body)

    # A path the rewrite missed would 404 in WordPress while the local preview
    # looks fine, so it stops the build instead.
    body = re.sub(r'url\((assets/[^)"\']+)\)',
                  lambda m: "url(<?php echo esc_url( conify_site_asset( %s ) ); ?>)" % php_str(m.group(1)[len("assets/"):]), body)

    stray = re.search(r'[\w-]+="(assets/[^"]+)"|url\((assets/[^)]+)\)', body)
    if stray:
        raise SystemExit("%s: %s was not rewritten to a plugin asset" % (path, stray.group(1)))

    php = """<?php
/**
 * %(label)s
 *
 * Generated by _partials/wordpress.py from %(src)s on %(stamp)s.
 * Do not edit this file: change the static site and regenerate.
 */
defined( 'ABSPATH' ) || exit;
?><!doctype html>
<html <?php language_attributes(); ?> class="no-js">
<head>
<meta charset="<?php bloginfo( 'charset' ); ?>">
<meta name="viewport" content="width=device-width,initial-scale=1">
<script data-no-optimize="1" data-no-defer="1">
document.documentElement.classList.replace('no-js','js');
// Safety net: if a cache plugin holds conify.js back, show the page without
// its entrance animations instead of leaving sections invisible.
setTimeout(function(){if(!window.conifyReady)document.documentElement.classList.replace('js','no-js');},2500);
</script>
<?php wp_head(); ?>
</head>
<body <?php body_class( %(body_class)s ); ?>>
<?php wp_body_open(); ?>
%(body)s
<?php wp_footer(); ?>
</body>
</html>
""" % {"label": label, "src": os.path.relpath(path, SITE), "stamp": time.strftime("%Y-%m-%d %H:%M"),
       "body_class": php_str(body_class), "body": body.strip()}
    return php, uses_viz, slots, title, description


def read_redirect_list():
    """redirects.csv → (legacy redirects {path: [page, #anchor]}, text page slugs)."""
    legacy, text_pages = {}, []
    with open(REDIRECT_LIST, encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f, delimiter=";"):
            path, action, target = row["Old address"].strip(), row["Action"].strip(), row["Target"].strip()
            if action == "redirect":
                key, _, anchor = target.partition("#")
                if key != "index" and key not in PAGES:
                    raise SystemExit("redirects.csv: unknown target %r for %s" % (target, path))
                legacy[path] = [key, "#" + anchor if anchor else ""]
            elif action.startswith("keep (text page)"):
                text_pages.append(path.strip("/"))
    return legacy, text_pages


def lint(path):
    """PHP syntax check (skipped when PHP is not installed)."""
    if not os.path.exists(PHP):
        return
    r = subprocess.run([PHP, "-l", path], capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit("PHP syntax error in %s:\n%s" % (path, r.stdout + r.stderr))


def main():
    # Always start from a fresh static build.
    subprocess.run([sys.executable, os.path.join(HERE, "build.py")], check=True, stdout=subprocess.DEVNULL)

    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)

    version = time.strftime("1.3.%Y%m%d.%H%M")
    templates, viz, form_templates, seo = {}, [], {}, {}
    for lang, folder in LANGUAGES.items():
        seo[lang] = {}
        for key in list(PAGES) + list(GENERIC) + ["404"]:
            label = PAGES[key][0] if key in PAGES else GENERIC.get(key, "Conify – 404")
            php, uses_viz, slots, title, description = convert(os.path.join(SITE, folder, key + ".html"), label)
            name = PLUGIN + "/" + template_file(key)
            write(os.path.join(OUT, "templates", lang, template_file(key)), php)
            if key not in GENERIC:          # a text page keeps its own title (Yoast)
                seo[lang][name] = {"title": title, "description": description}
            if key in PAGES or key in GENERIC:
                templates[name] = label
            if uses_viz and name not in viz:
                viz.append(name)
            if slots:
                form_templates[name] = slots
        print("templates %s: %d pages, %d general, 404" % (lang, len(PAGES), len(GENERIC)))

    legacy, text_pages = read_redirect_list()
    print("old addresses: %d redirects, %d text pages" % (len(legacy), len(text_pages)))

    pages = {key: {"template": PLUGIN + "/" + template_file(key), "slug": slug, "title": title,
                   "reuse": reuse, "fallback": fallback}
             for key, (_, slug, title, reuse, fallback) in PAGES.items()}
    data = {
        "languages": list(LANGUAGES),
        "templates": templates,
        "pages": pages,
        "viz": viz,
        "hidden": [PLUGIN + "/" + template_file(k) for k in HIDDEN],
        "forms": FORMS,
        "form_templates": form_templates,
        "seo": seo,
        "redirects": {old: list(target) for old, target in REDIRECTS.items()},
        "text_pages": text_pages,
        "legacy": legacy,
        "fonts": FONTS,
    }
    write(os.path.join(OUT, "includes", "data.php"),
          "<?php\n// Generated by _partials/wordpress.py on %s. Do not edit.\n"
          "defined( 'ABSPATH' ) || exit;\n\n"
          "define( 'CONIFY_SITE_VERSION', %s );\n\n"
          "function conify_site_data() {\n\treturn %s;\n}\n"
          % (time.strftime("%Y-%m-%d %H:%M"), php_str(version), php_value(data)))

    # Hand-written PHP, with the version number filled in.
    for root, _, files in os.walk(SOURCES):
        for name in files:
            if not name.startswith("."):
                src = os.path.join(root, name)
                write(os.path.join(OUT, os.path.relpath(src, SOURCES)), read(src).replace("{{VERSION}}", version))
    # Shared tools (updates from GitHub, notice bar, staging noindex): _shared/wordpress/ at the repo root.
    shared_src = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(HERE))), "_shared", "wordpress")
    shutil.copytree(shared_src, os.path.join(OUT, "shared"), ignore=shutil.ignore_patterns(".*", "README.md"))
    for sub in ["", "includes", "templates"] + ["templates/" + lang for lang in LANGUAGES]:
        write(os.path.join(OUT, sub, "index.php"), "<?php\n// Silence is golden.\n")

    checked = 0
    for root, _, files in os.walk(OUT):
        for name in files:
            if name.endswith(".php"):
                lint(os.path.join(root, name))
                checked += 1

    os.makedirs(os.path.join(OUT, "assets", "css"))
    os.makedirs(os.path.join(OUT, "assets", "js"))
    for css in ("conify.css", "wordpress.css"):
        shutil.copy(os.path.join(SITE, "css", css), os.path.join(OUT, "assets", "css", css))
    for js in ("conify.js", "viz.js"):
        shutil.copy(os.path.join(SITE, "js", js), os.path.join(OUT, "assets", "js", js))
    for sub in ("logos", "icons", "viz", "fonts", "renders", "video"):
        # git keeps no empty folders, so a folder with nothing left in it is skipped
        if os.path.isdir(os.path.join(SITE, "assets", sub)):
            shutil.copytree(os.path.join(SITE, "assets", sub), os.path.join(OUT, "assets", sub))

    zpath = os.path.join(OUT_ROOT, PLUGIN + ".zip")
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
        for root, _, files in os.walk(OUT):
            for name in sorted(files):
                if not name.startswith("."):
                    full = os.path.join(root, name)
                    z.write(full, os.path.relpath(full, OUT_ROOT))
    tested = "not tested (PHP not installed)"
    if os.environ.get("REQUIRE_PHP") and not os.path.exists(PHP):
        raise SystemExit("REQUIRE_PHP is set but PHP was not found: the plugin would ship untested.")
    if os.path.exists(PHP):
        r = subprocess.run([PHP, os.path.join(HERE, "wordpress-tests", "smoke.php"), OUT], capture_output=True, text=True)
        if r.returncode != 0:
            raise SystemExit("Smoke test failed:\n" + r.stdout + r.stderr)
        tested = "smoke test: " + r.stdout.strip().splitlines()[-1]
    lint_note = "%d PHP files syntax-checked, %s" % (checked, tested) if os.path.exists(PHP) else "PHP not installed, not checked"
    print("plugin    %s\n          version %s, %s" % (zpath, version, lint_note))


if __name__ == "__main__":
    main()

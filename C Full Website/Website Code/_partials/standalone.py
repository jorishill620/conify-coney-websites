#!/usr/bin/env python3
"""
Makes self-contained copies of the built pages: CSS, JavaScript and images are
pasted into the file itself, so one .html file is the whole page. Handy for
mailing a page, opening it without a server, or pasting the code somewhere.

    python3 _partials/standalone.py            # every page -> _standalone/
    python3 _partials/standalone.py index      # just the homepage
    python3 _partials/standalone.py index | pbcopy   # straight to the clipboard

Run _partials/build.py first if you changed anything in _src/ or _partials/.
Only Google Fonts still loads from the web; everything else is inside the file.
"""
import base64, os, re, sys

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(SITE, "_standalone")
MIME = {".png": "image/png", ".svg": "image/svg+xml", ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp",
        ".ico": "image/x-icon"}

def inline(name):
    with open(os.path.join(SITE, name), encoding="utf-8") as f:
        html = f.read()
    for tag, path, wrap in (
        ('<link rel="stylesheet" href="css/conify.css">', "css/conify.css", "<style>\n%s\n</style>"),
        ('<script src="js/conify.js"></script>', "js/conify.js", "<script>\n%s\n</script>"),
        ('<script src="js/viz.js"></script>', "js/viz.js", "<script>\n%s\n</script>"),
    ):
        if tag in html:
            with open(os.path.join(SITE, path), encoding="utf-8") as f:
                html = html.replace(tag, wrap % f.read())

    def asset(m):
        path = os.path.join(SITE, m.group(2))
        if not os.path.exists(path):
            return m.group(0)
        mime = MIME.get(os.path.splitext(path)[1].lower(), "application/octet-stream")
        with open(path, "rb") as f:
            return '%s="data:%s;base64,%s"' % (m.group(1), mime, base64.b64encode(f.read()).decode())
    return re.sub(r'(href|src)="(assets/[^"]+)"', asset, html)

pages = sorted(n for n in os.listdir(SITE) if n.endswith(".html"))
wanted = [a if a.endswith(".html") else a + ".html" for a in sys.argv[1:]] or pages

if len(wanted) == 1 and not sys.stdout.isatty():
    sys.stdout.write(inline(wanted[0]))          # piped, e.g. to pbcopy
else:
    os.makedirs(OUT, exist_ok=True)
    for name in wanted:
        html = inline(name)
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(html)
        print("standalone %-30s %8.0f KB" % (name, len(html.encode()) / 1024))
    print("\n-> %s" % OUT)

#!/usr/bin/env python3
"""
Builds the homepage concepts into standalone HTML files (one file each, no
external assets except Google Fonts), so they can be opened, mailed or
compared side by side.

    python3 "_build.py"

00-original.html is generated from the Apple-inspired homepage in
"Website Code" (run that site's build first if you changed it).

Sources live in _src/. They may include partials from the main site:
    <!--#include renders/knime.html-->
and use {{logo}}, {{logo-white}} and {{icon}} for the Conify logo as data URIs.
"""
import base64, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(os.path.dirname(HERE), "Website Code")
PARTIALS = os.path.join(SITE, "_partials")
INCLUDE_RE = re.compile(r"<!--#include\s+([\w./-]+)\s*-->")

def data_uri(path):
    with open(path, "rb") as f:
        return "data:image/png;base64," + base64.b64encode(f.read()).decode()

TOKENS = {
    "{{logo}}": data_uri(os.path.join(SITE, "assets/logos/conify-logo.png")),
    "{{logo-white}}": data_uri(os.path.join(SITE, "assets/logos/conify-logo-white.png")),
    "{{icon}}": data_uri(os.path.join(SITE, "assets/icons/icon-32.png")),
}

def expand(text, depth=0):
    def sub(m):
        with open(os.path.join(PARTIALS, m.group(1)), encoding="utf-8") as f:
            return expand(f.read().strip(), depth + 1)
    return INCLUDE_RE.sub(sub, text)

def build_original():
    """00-original.html: the Apple-inspired homepage from Website Code, made
    standalone (CSS, JS and images inlined). Links to other pages point back
    into Website Code, so they still open the full site."""
    with open(os.path.join(SITE, "index.html"), encoding="utf-8") as f:
        html = f.read()
    with open(os.path.join(SITE, "css/conify.css"), encoding="utf-8") as f:
        html = html.replace('<link rel="stylesheet" href="css/conify.css">', "<style>\n" + f.read() + "\n</style>")
    with open(os.path.join(SITE, "js/conify.js"), encoding="utf-8") as f:
        html = html.replace('<script src="js/conify.js"></script>', "<script>\n" + f.read() + "\n</script>")
    # The interactive product visuals only live on product pages; the homepage has none.
    html = html.replace('<script src="js/viz.js"></script>', "")

    def asset(m):
        path = os.path.join(SITE, m.group(2))
        mime = "image/svg+xml" if path.endswith(".svg") else "image/png"
        with open(path, "rb") as f:
            return '%s="data:%s;base64,%s"' % (m.group(1), mime, base64.b64encode(f.read()).decode())
    html = re.sub(r'(href|src)="(assets/[^"]+)"', asset, html)
    html = re.sub(r'href="([\w-]+\.html(?:#[^"]*)?)"', r'href="../Website%20Code/\1"', html)
    html = html.replace("<title>Conify · ", "<title>Concept 00 · Original · Conify · ", 1)

    with open(os.path.join(HERE, "00-original.html"), "w", encoding="utf-8") as f:
        f.write(html)
    print("built %-28s %7d bytes" % ("00-original.html", len(html)))

build_original()

for name in sorted(os.listdir(os.path.join(HERE, "_src"))):
    if not name.endswith(".html"):
        continue
    with open(os.path.join(HERE, "_src", name), encoding="utf-8") as f:
        html = expand(f.read())
    for k, v in TOKENS.items():
        html = html.replace(k, v)
    with open(os.path.join(HERE, name), "w", encoding="utf-8") as f:
        f.write(html)
    print("built %-28s %7d bytes" % (name, len(html)))

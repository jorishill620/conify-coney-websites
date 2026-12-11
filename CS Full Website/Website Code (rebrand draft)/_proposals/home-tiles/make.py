"""Builds _proposals/home-tiles/index.html from the built homepage.

Three directions for the homepage tiles Advies / Realisatie / Training: same
copy, same shape (centred text, screen below). Switch with ?v=now|a|b|c.
Run after `python3 _partials/build.py`:  python3 _proposals/home-tiles/make.py
"""
import pathlib, re

here = pathlib.Path(__file__).resolve().parent
root = here.parents[1]
html = (root / "index.html").read_text()

sprite = re.search(r'<svg class="sprite".*?</svg>\n', html, re.S).group(0)
start = html.index('<div class="tiles" id="start">')
end = html.index('</div>\n', html.index('aria-labelledby="t-tr"'))
end = html.index('</div>', html.index('</section>', end)) + len('</div>')
tiles = html[start:end].replace(' data-reveal', '')
assert tiles.count('<section class="tile') == 3, tiles.count('<section class="tile')

# Floating labels over each screen (qualitative, no figures) and a big word for B
EXTRA = {
    "t-adv": ("advies", "ANALYSEREN", [("g-search", "Knelpunt in kaart"), ("g-lightbulb", "Advies op maat")]),
    "t-uit": ("realisatie", "TRANSFORMEREN", [("g-database", "Data ontsloten"), ("g-check-circle", "Rapport opgeleverd")]),
    "t-tr": ("training", "OVERDRAGEN", [("g-users", "Op je eigen casus"), ("g-user-check", "Daarna zelfstandig")]),
}
for tid, (svc, word, chips) in EXTRA.items():
    i = tiles.index(f'aria-labelledby="{tid}"')
    s = tiles.rindex('<section class="tile', 0, i)
    tiles = tiles[:s] + tiles[s:].replace('<section class="tile ', f'<section class="tile ptile ptile--{svc} ', 1)
    art = tiles.index('<div class="tile__art">', s)
    chip_html = "".join(
        f'<span class="pchip pchip--{n}"><svg class="glyph" aria-hidden="true"><use href="#{ic}"/></svg>{txt}</span>'
        for n, (ic, txt) in enumerate(chips, 1))
    ins = f'<div class="tile__art"><span class="pword" aria-hidden="true">{word}</span>{chip_html}'
    tiles = tiles[:art] + tiles[art:].replace('<div class="tile__art">', ins, 1)

page = (here / "template.html").read_text().replace("{{sprite}}", sprite).replace("{{tiles}}", tiles)
(here / "index.html").write_text(page)
print("written", len(page), "bytes")

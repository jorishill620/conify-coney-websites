# Product visuals as the developers delivered them

The five files here are the original deliveries, unchanged. They are kept as
provenance: when a new version arrives, diff it against the file here to see
what actually changed before pasting it over the partial.

| Delivered file | Lives on the site as | Scoped to | Page and section |
|---|---|---|---|
| `kai-animatie-voorbeeld.html` | `_partials/viz/knime-kai.html` | `.kai-demo` | KNIME, "Beschrijf het. Bouw het. Voer het uit." |
| `acl-analytics-demo.html` | `_partials/viz/acl-run.html` | `.acl-run` | ACL Analytics, "Draai een test. Op alles." |
| `evidant-find-phrases-animatie.html` | `_partials/viz/evidant-dtr.html` | `.dtrfp` | Evidant, "Ruwe systeemdata erin." |
| `process-science-animatie.html` | `_partials/viz/process-map.html` | `.psf` | Process Science, "Kijk hoe je proces stroomt." |
| `3rdrisk-ecosysteem.html` | `_partials/viz/3rdrisk-ecosystem.html` | `.cfe` | 3rdRisk, "Zie je hele keten." |

Diligent keeps its own risk matrix, which still runs from `js/viz.js`
(`modules.riskmap`).

## What was changed on the way in

Each partial's header comment lists its own changes. In short:

- **KNIME** — the 152 KB sprite moved out of the markup into
  `assets/viz/knime-kai.webp`, so the page is 26 KB of markup and a cached
  image instead of 207 KB of base64 on every load. The section's last sentence
  changed from "Kies hieronder een opdracht" to the developers' own line,
  because the visitor no longer picks the prompt.
- **ACL Analytics** — nothing inside the component; its caption is retinted for
  the dark section it sits in (section 33 of `css/conify.css`).
- **Evidant** — `--dtrfp-note` is Conify yellow, which the delivery's own
  comment asks for.
- **Process Science** — its own Google Fonts `<link>` was removed; Inter and
  Roboto Mono joined the site's single font request instead of adding a second
  call to Google.
- **3rdRisk** — `--cfe-red` and `--cfe-brand` carry the page's violet instead of
  3rdRisk red, so the visual matches the rest of the page (Joris's call,
  12 October 2026). The risk scale stays green, amber and red: that is a scale,
  not a brand colour.

## How to put a new version in

1. Drop the new file here, replacing the old one.
2. Copy the component out of it into the matching partial, keeping the header
   comment at the top of that partial.
3. Redo the changes that partial's header lists.
4. `python3 _partials/wordpress.py`, then check the page in the browser.

Anything about the component meeting the site — theme colours, the `?qa`
exclusion — belongs in section 33 of `css/conify.css`, not in the partial, so
it survives step 2.

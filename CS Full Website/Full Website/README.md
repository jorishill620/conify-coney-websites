# Coney Solutions — Full Website (v2)

The new build. Same principle as before: static, no build step, plain HTML +
one design system + one experience layer. What's new is that the homepage is
a **sequence of scroll-driven scenes** instead of stacked blocks, and that the
proof of "we are data people" is carried by working visuals rather than
stock imagery.

`../Draft Full Website/` is the previous version, kept intact as the source of
truth for copy and for the pages that still have to be rebuilt.

## Status — two homepage variants, pick one

Both are complete and use **exactly the same copy**. They differ in what the
page does with it. Everything else (consultancy, advisory-partner,
analytics-partner, training, about, contact) is still only in the draft, so
the nav and card links 404 until those pages are rebuilt here.

| | **A · `index.html`** | **B · `index-mercury.html`** |
|---|---|---|
| Reference | `Style Guide/homepage-05-scroll-experience` | mercury.com |
| Premise | the page moves, the content rides along | the page is still, **the product moves** |
| Motion | pinned stages, word-by-word reveal, zoom-through, scroll-driven rail | fade-and-rise, hover, and UI that ticks |
| Page height | ~18 viewports | ~7 viewports |
| Surfaces | warm aurora field, 26px radii, big shadows | near-white, pastel washes at moments only, hairlines, 12px radii |
| Headings | Montserrat 800/900, very large | Montserrat 700, calmer |
| Footer | navy | light, link-dense |
| Reads as | a story you scroll through | a product you could open a demo of |

Once you pick, the loser's `index-*.html` + its `css/`/`js/` pair can simply
be deleted — they share nothing but the design system and the assets.

## Structure

```
Full Website/
├── index.html                     variant A — scroll experience
├── index-mercury.html             variant B — Mercury-style
├── css/
│   ├── coney-design-system.css    shared, unchanged from the draft: tokens,
│   │                              buttons, nav shell, footer, forms
│   ├── coney-experience.css       variant A layer: atmosphere, glass nav, scenes
│   └── coney-mercury.css          variant B layer: hairlines, panels, tabs
├── js/
│   ├── coney.js                   shared: mobile menu, nav state, year
│   ├── coney-experience.js        variant A: scroll choreography + visuals
│   └── coney-mercury.js           variant B: live dashboard, tabs, visuals
├── assets/                        logos, client logos, icons (copied as-is)
├── favicon.ico, robots.txt
└── README.md
```

Two stylesheets and two scripts on purpose: the design system stays the
shared, quiet base that every inner page will use, and the experience layer
is the part that carries the motion. Inner pages can load the experience
layer for the nav and atmosphere and simply not use the scene classes.

## Variant B · the sections (`index-mercury.html`)

Same content, restructured into a calm document. The argument is carried by
product panels rather than by choreography.

| Section | What it does |
|---------|--------------|
| Hero | Terse claim, then a **live dashboard** below it — a real SVG chart with a working 24 uur / 7 dagen / 30 dagen switcher, hover read-out, and an anomaly feed. The panel overlaps the section below it. |
| Client wall | Still, evenly spaced, greyscale. |
| Aanpak | The three capabilities as a **vertical tab list**: clicking one swaps the product panel beside it (population scan / rule set / handover curve). Arrow keys work. |
| Wat wij doen | Editorial two-column, hairline rules, one warm gradient panel for the "drive" statement. |
| Diensten | Four hairline cards in a row, plus a full-width strip for the undecided reader. |
| Process mining | The map inside a product panel, with the designed/actual toggle in its title bar. |
| Proof · quote · organisaties · CTA | Hairline stat row, understated quote, two cards, pastel-gradient closing panel. |

Where variant A puts the same numbers behind scroll positions, B puts them
behind controls — the reader can poke at the data instead of scrolling past
it. Nothing here hijacks the scroll, and the whole page is about a third the
height of variant A.

## Variant A · the scenes (`index.html`)

| # | Section | What it does |
|---|---------|--------------|
| 1 | `.scHero` | Claim + live control monitor. Over 240vh the copy lifts away and the monitor glides to the centre of the screen and grows. |
| 2 | `.scLogos` | Client marquee (Shurgard, Centric, Rabobank). |
| 3 | `.scSay` | The promise, lit word by word as you scroll. |
| 4 | `.scDo` | "Wat wij doen" — sticky heading, revealing panels, navy drive band. |
| 5 | `.scPin` | Three capabilities, each with its own working visual in a pinned column. |
| 6 | `.scZoom` | Scroll straight through the number 37 into its consequence. |
| 7 | `.scFlow` | Process map that draws itself, with a designed/actual toggle. |
| 8 | `.scRail` | Diensten on a horizontal rail driven by vertical scroll. |
| 9–12 | `.scNums` `.scQuote` `.scOrgs` `.scCta` | Proof, testimonial, two-organisations routing, closing CTA. |

## The visuals are generated, not drawn once

(Both variants. Variant B's dashboard adds the range switcher and a
"nice number" axis; otherwise the data and the logic are the same.)

Nothing on this page is a screenshot or a stock image. Every graphic is inline
SVG or CSS, and the moving ones are driven by `js/coney-experience.js`:

- **Control monitor (hero)** — an SVG area chart of transaction volume per
  hour. A new hour arrives every 2.8s and the shape tweens into it, so it
  reads as a running system. Three hours carry a flag; hovering the plot gives
  a cursor and a read-out. The series comes from a **seeded** generator, so it
  animates but renders identically on every load (screenshots stay stable).
- **Population scan** — 216 tiles stand in for 1.412.908 grootboekregels. The
  scan sweeps, the counter and bar run with it, and the three tiles holding
  findings light up at the end. Hover or keyboard-focus a lit tile to see
  which rule fired. The three findings are 13 + 7 + 17 = **37**, the same 37
  the hero monitor, the zoom scene and the process map report.
- **Control monitoring log** — rule set with per-rule sparklines and a run
  clock that keeps ticking.
- **Handover curve** — our involvement falling while the client team's rises,
  drawn on entry. This is the "we make ourselves redundant" claim as a chart.
- **Process map** — self-drawing edges, a travelling pulse, hover-to-isolate
  steps, and a toggle between the designed process and the real one.

## Editing rules (unchanged from the draft, plus two)

- Styling comes from tokens and components, not per-page CSS. New pattern →
  add it to `coney-experience.css`; new colour/size → change the token in
  `coney-design-system.css`.
- Icons: inline SVG, Feather/Lucide style, 2px rounded strokes. **No emoji.**
- Copy: Dutch, `lang="nl"`. Slugs stay English.
- Positioning: consultancy & support only — all tooling/licensing intent
  routes to Conify (rail CTA, two-organisations section, footer card).
- **New — scene naming.** Scene components are prefixed `sc`. The design
  system already owns `.hero`, `.step`, `.quote` and `.card`; the scenes never
  reuse those names, so the two files can never fight.
- **New — every scene must degrade.** Three states have to keep working:
  JS off (`.no-js` rules), `prefers-reduced-motion` (end state, no
  choreography), and ≤900px (stages unpin, the rail scrolls by touch, and the
  three pinned visuals move inside their own step).

## Still to confirm before launch

Carried over from the draft, and all still open:

- The illustrative figures: **37** afwijkingen, **1.412.908** regels, the rule
  names and the 04:12 run time. They are internally consistent but they are
  placeholders — confirm or replace them.
- `[[X]]` placeholders in the proof section, plus bezoekadres, KvK number,
  phone and email in the footer.
- Client logos are PNG; the Coney logo should become an SVG.
- Self-host Montserrat / IBM Plex Sans / IBM Plex Mono instead of the Google
  Fonts CDN.
- `og-default.png` does not exist yet — the OG tag points at it.
- Form endpoint, analytics choice, hosting account.

## Local preview

```
cd "Full Website" && python3 -m http.server 8080
```

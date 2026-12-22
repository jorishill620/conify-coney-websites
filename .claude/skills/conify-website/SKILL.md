---
name: conify-website
description: Change the Conify website — copy, design, sections, interactive visuals — and deliver it as the "Conify Site" WordPress plugin zip. Use for any request to edit, add, fix or review a page, component, style or visual on conify.nl, stage2.conify.nl, or anything under "C Full Website/Website Code". Also covers the Coney Solutions twin site, which runs on the same machinery.
---

# Conify website

A static site in `C Full Website/Website Code/` that goes live on the existing
conify.nl WordPress through a generated plugin. Plain HTML, one stylesheet, two
scripts, no framework. Staging is **stage2.conify.nl**.

Read `C Full Website/Website Code/README.md` for the design system and the
apple.com patterns it follows. It is thorough but has drifted in places; this
skill is the current word where the two disagree.

## Golden rules

These come from Joris and hold in every session.

1. **Never log in to WordPress.** No wp-admin, not on staging, not on live. You
   open a pull request; after review GitHub publishes the release and a person
   installs it. Reading public staging pages is fine.
2. **Never enter credentials or submit a form on his behalf.** Ask him.
3. **Never click "Verbinding verbreken"** on the plugin's setup screen.
4. **Do not switch on the 190 old-address redirects** until Joris approves
   `_partials/redirects.csv`.
5. **Do not delete the staging test pages** (HTML Test Homepage, HTML Test
   KNIME, Plugin Test Page).
6. **Never invent a claim.** No figures, customer names, quotes, durations or
   prices that are not already in the source or verified against a primary
   source. If copy needs one, write around it and say so. `BACKLOG.md` lists the
   claims already under review — do not quietly resolve them.
7. **No emojis as icons.** Inline line-style SVG from `_partials/icons.html`
   (Feather/Lucide, 2px rounded strokes). Add a new `<symbol>` there if needed.

## Where things live

Everything below is relative to `C Full Website/Website Code/`.

| You want to change | Edit |
|---|---|
| Page copy or structure | `_src/<page>.html` |
| Nav, flyouts, mobile menu | `_partials/header.html` |
| Footer, sitemap columns | `_partials/footer.html` |
| The closing "Take control." block | `_partials/cta.html` |
| Homepage hero words (both hero versions) | `_partials/hero-copy.html` |
| The featured product under the hero | `featured:` in the `_src/index.html` meta block; copy in `_partials/featured/<product>.html` |
| A product "render" (the app-window SVG) | `_partials/renders/<product>.html` — updates homepage, product page and lineup card at once |
| A lineup card (Technologie page) | `_partials/lineup/<product>.html` |
| The implementation + training block on product pages | `_partials/included.html` (one text, each page passes `product`, `training`, `training_text`) |
| Conify's role on the Diligent page | `_partials/diligent-role.html` |
| A product visual (KNIME, ACL, Process Science, Evidant, 3rdRisk) | the whole self-contained component in `_partials/viz/`; see `_proposals/newviz/README.md` before changing one |
| A product window (the app shot on the tiles, heroes and lineup cards) | `_partials/renders/<product>.html`; see `_proposals/newrenders/README.md` before changing one |
| The Diligent risk matrix, the keuzehulp, the parked desk film | markup in `_partials/viz/`, behaviour in `js/viz.js`, styles in section 27 of `css/conify.css` |
| How a delivered component meets the site (themes, `?qa`) | section 33 of `css/conify.css`, never the partial |
| Colours, type scale, spacing | the token block at the top of `css/conify.css` |
| Anything else visual | `css/conify.css`, numbered sections — find the right one, don't append at the bottom |
| Behaviour (nav, tabs, modals, scrub, reveal) | `js/conify.js` |

**Never hand-edit the `.html` files in the site root.** They are build output
and will be overwritten. `_standalone/` is output too.

Includes work inside any source: `<!--#include renders/knime.html-->`, and can
pass values that fill `{{name}}` placeholders in the partial. A page adds
footer footnotes with a `<!--notes …-->` block and a breadcrumb with `crumbs:`
in its meta block.

17 pages build: index, technologie, knime, diligent, acl-analytics,
process-science, evidant, 3rdrisk, implementatie, training, use-cases,
over-ons, contact, maak-een-afspraak, vind-een-match, tekstpagina, 404.

### Version switch

`_partials/build.py` has `VERSION = (1, 0)`. Finished work held back for a
later release stays in `_src/` wrapped in `<!--since:1.1 name-->…<!--/since:1.1-->`
or `<!--until:1.1 name-->…<!--/until:1.1-->`. `BACKLOG.md` says what is parked
and why. Currently parked: the homepage hero film and the homepage keuzehulp
tile.

## The loop

```bash
python3 _partials/build.py
```

Fast — use it while iterating on a page. Then verify in the browser (below).

```bash
python3 _partials/wordpress.py
```

Does everything: runs `build.py`, generates the plugin, syntax-checks every PHP
file, runs `_partials/wordpress-tests/smoke.php` (105 checks against a stand-in
for WordPress), and writes `../WordPress/conify-site.zip`. **A failing check
stops the build** — fix the cause, and if the test itself encoded a stale
assumption, fix the test to derive the fact rather than hard-code it.

Version is stamped `1.3.YYYYMMDD.HHMM` automatically.

## Verifying in the browser

Mandatory for anything visible. Never ask Joris to check something you could
check yourself.

- `preview_start {name: "conify-site"}` → port 4321.
- `?qa` on any URL renders the finished state (no reveal, no scrub, no
  autoplay). `&y=1800` shifts the page to an offset. `?desk=<seconds>` freezes
  a desk-film frame.
- Measure rather than squint: `javascript_tool` for computed colour,
  line-height, wrap behaviour and overflow. Screenshot for the judgement call.
- Check 1440 and 375. `resize_window {preset: "mobile"}`, and reset to
  `desktop` when done.
- Compute contrast numerically whenever a brand colour lands on a light
  background, and say the number in your reply.

Harness quirks that will waste your time otherwise:

- **Screenshots lag one tool call.** A screenshot batched after a scroll shows
  the pre-scroll frame. Scroll in one call, screenshot in the next.
- **`requestAnimationFrame` is paused while the preview pane is hidden.** Anything
  scroll-driven (`.scrub` word lighting, `data-reveal`, the viz modules) will
  look dead. A real `computer` scroll plus a screenshot forces frames. The code
  is fine; the pane was asleep.
- **`?qa` skips the scrub word-splitting entirely**, so `.hl` highlights render
  as plain ink. Test highlight colours without `?qa`.
- The page scroller is the document; `window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 56)`
  clears the sticky nav.

## Writing copy

- Site copy is **Dutch**; you talk to Joris in **English**.
- Improve thin copy rather than translating it as-is.
- Match the voice already on the page: short declaratives, concrete nouns, no
  marketing abstractions. Headlines are Apple-style and often end in a period.
- Fix Dutch that is wrong even when Joris wrote it ("ter behoefte van" →
  "ten behoeve van", compounds closed up: `vragenuren`, `roadmapsessies`), and
  tell him you did.
- Product names: **ACL Analytics** (never "Audit Analytics"), **3rdRisk**,
  **Diligent One Platform**, **KNIME Analytics Platform**, **Process Science**,
  **Evidant**. The tagline **operate · comply · innovate** is always lowercase.
- CTAs point at `maak-een-afspraak.html`. The contact page is deliberately
  secondary — it stays reachable from the nav, the footer, the newsletter
  anchors and the appointment page, and that is all.
- **Positioning matters.** Conify sells software, implementation and tool
  training. Consultancy, co-sourcing and "we do the analysis for you" belong to
  Coney Solutions. Copy that drifts into the second is a bug worth flagging.

## Delivering

Since November 2026 several colleagues ask for changes, and releases come from
GitHub. You never upload, and you no longer hand over a `.zip` unless asked.

1. Work on a branch (`git checkout -b <short-name>`), never on `main`.
2. Build the plugin, confirm the smoke test passes. If you touched
   `_shared/wordpress/`, also build the Coney plugins and run
   `bash _shared/tests/run-wordpress-test.sh`.
3. Commit with a message that says what changed and why, then push the branch.
4. Open a pull request (the template asks for it): what changed, which staging
   pages to check, and whether a page was added or removed (then **"Verbind alle
   pagina's opnieuw"** is needed after the update).
5. Tell the person who asked: the pull request link, what to check, and that a
   reviewer (Michael or Joris) has to approve and merge it. After the merge GitHub
   publishes a release; staging installs it by itself within about 12 hours, or at
   once via Plugins → *Controleer op updates* → **Nu bijwerken**.

The person asking may not be Joris and may not know this project. Ask before
touching positioning, prices, claims or anything in `BACKLOG.md`'s open decisions.

Then report honestly: what you changed, what you verified and how, what you
changed that was not asked for, and what you deliberately left alone.

## Traps that have already cost time

- **`.checks li` and inline markup.** The tick is absolutely positioned, not a
  grid cell, because a grid item turns every inline `<a>`, `<strong>` or `<sup>`
  into a cell of its own and shatters the sentence. Don't "simplify" it back.
- **The site has no default inline-link style.** A link inside body copy renders
  as plain text. Give it an underline where you add one.
- **Source files use literal accented characters**, not HTML entities. A
  scripted find-and-replace built from a terminal-mangled read will silently
  match nothing — always `assert` your search string in the script.
- **`use-cases.html#voor-*` anchors are not broken.** They are `data-hash` tab
  targets resolved by JS. A naive link checker will report ~136 false positives.
- **Smoke-test lists drift.** The page count and the "which pages load viz.js"
  list both broke when the site changed. They derive from `conify_site('pages')`
  and `conify_site('viz')` now; keep new assertions derived too.
- **Brand yellow `#fcc00a` is 1.66:1 on white** — below the 3:1 minimum for
  large text. Joris has twice chosen brand fidelity over contrast (the KNIME
  hero, the Over ons scrub). Implement what he asks, state the number plainly,
  offer the alternative once, and move on.
- **Microsoft Bookings cannot be framed over http** (`frame-ancestors https:`),
  so the agenda on `maak-een-afspraak.html` always shows its standby layer in
  the local preview. That is the fallback working, not a bug.
- **`?qa` freezes animation with `!important`,** which killed the delivered
  product visuals (3rdRisk rendered an empty canvas). They are excluded through
  the `.viz-embed` wrapper. Anything new that drives its own motion needs that
  wrapper too.
- **The delivered visuals are scaled to fit one screen** by `fitVisuals` in
  `js/conify.js`. It measures the component, then shrinks it with `zoom` or,
  when the height follows the width through an aspect ratio, with a narrower
  box — it probes which. Two things that bit: a wrapper's first element child
  can be the delivery's own `<style>` block, so it takes the tallest real
  child; and it must not be wrapped in `raf()`, because the components draw
  themselves over the first second and an animation frame is not guaranteed.
  Phones are left alone on purpose: a stacked layout scaled to one screen is
  illegible.
- **The WordPress asset rewrite only knew `src=` and `href=`** until the KNIME
  sprite arrived on a `data-` attribute. It now takes any attribute, and the
  build stops if a path is left pointing at `assets/` — which would 404 live
  while the local preview looked perfect.
- **A delivered component can claim an attribute the site already uses.** The
  ACL demo marks its own tabs `data-tabs`, which the site's segmented-control
  code grabbed; it found no `.seg`, threw, and took every module below it with
  it, silently, on that page only. Check the console on a page after dropping a
  new component in, and keep site selectors narrow.
- **A delivery's own weight has to come out before it ships.** The windows
  embedded 452 KB of base64 fonts and 125 KB of inline world map, on pages that
  show five to eight of them. Fonts to `assets/fonts/`, big static art to
  `assets/renders/`, then check the page weight.
- **`standalone.py` matched the asset tags as literal text**, so once build.py
  started stamping `?v=…` on them it silently inlined nothing and produced a
  file that still linked to `css/conify.css`. Opened anywhere but the project
  folder it was an unstyled wall of text. It matches by pattern now and stops
  with an error if it does not inline all three. **Always open a standalone
  file before sending it** — the failure is silent and the file still looks
  plausible on disk.

## Open questions and current state

**Read `BACKLOG.md` (repo root) first when picking the work up cold.** It is the
live list: what is parked for V1.1, the open CEO decisions ("We reageren binnen
één werkdag", KNIME reseller status, the "12 dagen" delivery claim, the Dutch
customer quote) and the **Loose ends** — small concrete jobs nobody has to
decide on. Add to it rather than keeping a second list anywhere else.

`C Full Website/Website Code/README.md` §5 and §6 hold the pre-launch items and
the vendor claims still to verify.

## The Coney twin

`CS Full Website/Website Code/` is the same machinery in Coney colours, on
stage1.coneysolutions.nl, packaged as `coney-site.zip` by its own
`_partials/wordpress.py`. Same workflow, same rules. Its colours are navy
`#212c56`, red `#b8131a`, orange `#f37837`; its redirects also await approval.
Keep software and licensing off that site and route it to Conify.

## Reference

- `reference/wordpress-plugin.md` — how the plugin works: templates, the setup
  screen, form slots, text pages, redirects, languages, rollback.

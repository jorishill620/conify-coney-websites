# Conify — website (Apple-inspired rebuild)

A static rebuild of conify.nl. Plain HTML, one stylesheet, one script, no
framework. Deploys to Cloudflare Pages or Netlify by dropping this folder in.

Structure and interaction patterns follow apple.com (the homepage and the
product pages). Colour, type and voice are Conify's: navy and white, yellow as
the one accent, Montserrat and IBM Plex Sans, Dutch copy.

Copy is based on the live site (via `Conify_Website_English_Translation_2026-09.docx`)
and the partner documents in `Website + Images/Content/`. Thin copy was
tightened; every editorial decision is listed under **Open items**.

---

## 1. What is in here

```
Website Code/
├── index.html … 404.html ……… 17 built pages (do not hand-edit, see §2)
├── css/conify.css ……………… the whole design system
├── js/conify.js ………………… all behaviour (nav, galleries, tabs, modals)
├── js/viz.js ……………………… the interactive product visuals
├── assets/ ………………………… logos and icons
├── _src/ ………………………………… page sources: THIS is what you edit
├── _partials/ ……………………… header, footer, icons, renders, lineup cards, visuals (viz/), build script
├── _redirects, robots.txt, sitemap.xml
```

**Pages**

| Page | File |
|---|---|
| Home | `index.html` |
| Technologie (overview + comparison) | `technologie.html` |
| KNIME | `knime.html` |
| Diligent One | `diligent.html` |
| ACL Analytics | `acl-analytics.html` |
| Process Science | `process-science.html` |
| Evidant | `evidant.html` |
| 3rdRisk | `3rdrisk.html` |
| Implementatie | `implementatie.html` |
| Conify Training (was Academy; `/academy` redirects here) | `training.html` |
| Use cases | `use-cases.html` |
| Over Conify (incl. werkwijze, vacatures) | `over-ons.html` |
| Contact (incl. nieuwsbrief) | `contact.html` |
| Maak een afspraak (Microsoft Bookings) | `maak-een-afspraak.html` |
| Tekstpagina (the WordPress-editable template) | `tekstpagina.html` |
| Vind een match voor mij (keuzehulp; linked from the homepage) | `vind-een-match.html` |
| 404 | `404.html` |

---

## 2. How to change something

```bash
python3 _partials/build.py
```

- **Page copy** → edit the file in `_src/`, run the build.
- **Nav or footer** → `_partials/header.html` / `footer.html`, run the build.
- **A product "render"** (the app-window visual) → `_partials/renders/<product>.html`.
  It updates on the homepage, the product page and every lineup card at once.
- **A lineup card** (name, one-liner, three specs) → `_partials/lineup/<product>.html`.
- **An interactive visual** → markup in `_partials/viz/<product>-<name>.html`, data and
  behaviour in `js/viz.js` (one module per visual; the data sits at the top of each module).
  Styles are section 27 of `css/conify.css`.
- **The closing "Take control." block** → `_partials/cta.html`.
- **The featured product under the homepage hero** → change `featured:` in the meta
  block of `_src/index.html` to `knime`, `diligent`, `acl`, `process`, `evidant` or `3rdrisk`, or leave
  it empty to switch the slot off. The build drops that product's regular tile, so it
  never appears twice. Copy per product lives in `_partials/featured/<product>.html`;
  replace the "Uitgelicht" badge with a campaign line (e.g. "Webinar · 8 oktober") when there is one.
- **The implementation + training block on product pages** → `_partials/included.html`
  (one text for all six product pages; each page passes its product name, the anchor on
  `training.html` and its own training line). Implementation is presented as an optional
  service, not as something included in the licence; the old `incl-pill.html` label was
  removed in October 2026.
- **The desk film** (someone at a desk; scrolling moves the camera into the
  monitor, after which the screen settles into a card and plays on a loop) runs
  in two places, from the same machinery:
  - homepage hero → `_partials/viz/desk-3rdrisk.html`: the featured product on
    the screen. Act 1 is 3rdRisk at work, acts 2 and 3 are slides with the
    points from `_partials/featured/3rdrisk.html`. **Change the featured
    product and this scene has to be rewritten with it**; the captions name the
    product too. Styles: section 32 of `css/conify.css`.
  - Over ons → `_partials/viz/desk-data.html`: **parked since October 2026** (the
    caption overflowed its frame); the section was taken out of `_src/over-ons.html`
    and the partial kept. Raw data → workflow → dashboard,
    with the cursor at work in act 1 (`WIDE` / `NARROW`, `STEP`, `TRAVEL` in
    the module; the file it lands on gets `.is-focus`). A temporary home for
    this film. Styles: section 31.
  Both include `_partials/viz/desk-room.html` (the desk and the monitor) and are
  driven by `modules.desk` in `js/viz.js`.

  How it runs: the section is taller than the screen (200vh, 150vh with
  `.hs--short`, less on a phone) and the stage inside it sticks, so scrolling
  scrubs the camera in and back out again. At 45% the screen fills the stage,
  between 50% and 68% it settles into a card, and from there the three acts play
  on a 15-second loop while the section is on screen. In the **hero only**, the
  first gentle scroll glides the page to `SNAP` (0.72) so the camera move costs
  a flick; a hard fling, a scroll up, a key press or a new touch cancels it.

  The film drives itself with `requestAnimationFrame` **plus a 100 ms timer as a
  safety net**: some browsers and embedded previews never deliver animation
  frames, and without that net the whole thing stands still. Scroll updates run
  straight from the scroll handler for the same reason. Counters are any element
  with `data-count` (plus `data-act` for which act drives them).
  `?desk=<seconds>` freezes the loop at that second, to check one frame. Without
  JS, under `?qa` and under prefers-reduced-motion it is a still scene with the
  last act on the screen.
- **The keuzehulp "Vind een match voor mij"** → questions, answers and the scoring table are
  in `_src/vind-een-match.html` (the `match-data` block: each answer gives points per
  product; "why" is the reason shown in the result). The logic is module `match` in
  `js/viz.js`. A result's "Bespreek dit advies" puts the answers into the contact form's
  message field. `?match=demo` shows an example result.
- **Colours, sizes, spacing** → the token block at the top of `css/conify.css`.

**One page as a single file** (CSS, JavaScript and images pasted in, so the file
works on its own — for mailing a page, opening it without a server, or copying
the code somewhere):

```bash
python3 _partials/standalone.py            # every page -> _standalone/
python3 _partials/standalone.py index      # just the homepage
python3 _partials/standalone.py index | pbcopy   # straight to the clipboard
```

`_standalone/` is output only: never edit it, and leave it out of the deploy.

**WordPress** (the site goes live on the existing conify.nl WordPress):

```bash
python3 _partials/wordpress.py     # -> ../WordPress/conify-site.zip
```

This builds the site, then packs every page (plus the 404) into a plugin, "Conify Site",
that adds each page as a WordPress template and a setup screen (admin menu → Conify
Site) that connects all pages in one click and undoes it just as easily. Details and
install steps: `../WordPress/INSTALL.md`.

- **Hand-written PHP**: `_partials/wordpress/` (`conify-site.php` front end,
  `includes/admin.php` setup screen). **Generated**: one template per page per language,
  and `includes/data.php` (slugs, SEO texts, redirects, form slots) from the tables at
  the top of `_partials/wordpress.py`.
- **WordPress-only CSS** (admin bar, Gravity Forms in the Conify look): `css/wordpress.css`.
- **Forms**: `<!--wp:form contact-->…<!--/wp:form-->` in a page marks a spot that becomes
  the Gravity Form chosen on the setup screen.
- **Text pages** (privacy, legal, thank-you pages): template "Conify – Tekstpagina", designed
  in `_src/tekstpagina.html`. Title and text come from the WordPress page itself, so they stay
  editable there; for Beaver Builder pages the plugin shows the plain copy of the text that
  Beaver Builder keeps, without the old layout. Any page can be given this template.
- **Old addresses**: `_partials/redirects.csv` (semicolon-separated, opens in Excel/Numbers)
  lists every old page, blog post and archive with its fate: `redirect` → Target
  (`page#anchor`, `index` = homepage), `keep (text page)`, or already handled. Change a line,
  rebuild, upload. The redirects switch on under Conify Site → 5.
- **Languages**: templates live per language (`templates/nl/`). For English, build the
  English pages into `en/` and add `"en": "en"` to `LANGUAGES`; WPML/Polylang decides the
  language, the plugin picks the matching template, links stay within the language.
- **Checks**: when PHP is installed (`brew install php`), every build syntax-checks all
  PHP files and runs `_partials/wordpress-tests/smoke.php`, a test against a small
  stand-in for WordPress (connecting pages and Undo, every template, links, forms,
  SEO texts, redirects). A failing check stops the build.

Inside any source you can include a partial: `<!--#include renders/knime.html-->`.
An include can carry values that fill `{{name}}` placeholders in the partial, e.g.
`product="KNIME"` fills `{{product}}` (see `included.html` below).
A page can add footnotes to the footer with a `<!--notes ... -->` block, and a
breadcrumb with `crumbs:` in its meta block.

---

## 3. The design: what was taken from apple.com

| apple.com pattern | Here |
|---|---|
| Thin translucent global nav with full-width flyout menus and a blurred page behind | Technologie and Over ons flyouts; slide-in submenus on mobile |
| Homepage built from full-bleed product tiles: name, one line, two buttons, product image | Diligent One, KNIME, then a 2×2 grid: ACL Analytics, Process Science, Evidant, Implementatie & Academy |
| Product photography | **Product renders**: app-window UIs drawn in SVG (KNIME workflow, Diligent dashboard, ACL script, Process Science process map, Evidant refinery). Sharp at any size, real text |
| Sticky local nav with product name, section links and a Buy pill | Per product. From 1100px wide it is a slim rail on the left: dots per section, opens on hover or keyboard focus, shows itself open for a moment on arrival, steps aside at the footer. Below 1100px it is the horizontal bar with a dropdown |
| Hero image that settles as you scroll | `.phero__art` scales from 1.06 to 1 |
| "Get the highlights" gallery with dots, progress and play/pause | `.gallery` on KNIME, Diligent, Process Science and the homepage |
| Text that lights up word by word as you scroll | `.scrub` intro paragraphs |
| Big stat numbers | `.stats` |
| Feature cards with a "+" that open a detail sheet | Use cases and Diligent modules (`.fcard`, `.module` + `<dialog class="modal">`) |
| Segmented control ("Which model is right for you") | "Voor wie", KNIME Platform / Business Hub, ACL capabilities |
| "Explore the lineup" comparison with icon specs | `technologie.html`, plus a compact lineup at the bottom of every product page |
| Chapter nav with product icons | Top of `technologie.html` |
| Footer with footnotes, breadcrumb and directory | `.gf`, collapsible on mobile |
| Interactive product demos (the AirPods/Vision Pro "try it" moments) | One hands-on visual per product page, see below |

Each product has one identity colour (KNIME yellow, Diligent red, ACL orange,
Process Science blue, Evidant teal), used only in its render, name and icons.
Everything else stays navy/white/yellow.

Motion is skipped under `prefers-reduced-motion`.

**Interactive visuals** (added 15 September 2026). Each starts by itself when it scrolls
into view, then hands control to the visitor. All data is fictional and labelled as such.

| Page | Section | What it does |
|---|---|---|
| KNIME | `#probeer` | K-AI types a question and builds a six-node workflow node by node; the workflow runs with traffic lights and data packets; click any node to see its output table, the Bar Chart shows the top 5 |
| Diligent One | `#risicobeeld` | 5×5 risk matrix; switch inherent ↔ restrisico and the risks move to their new cells; click a risk for owner, scores and controls |
| ACL Analytics | `#probeer` | Pick a test (duplicates, functiescheiding, Benford, weekendboekingen): the ACLScript types out, runs over the full population, then shows exceptions or the Benford chart |
| Process Science | `#live` | Live process map with moving cases; a slider adds variants (KPIs update), "Toon knelpunt" slows the Levering → Factuur step |
| Evidant | `#dtr` | Raw SAP and bank rows run through the refinery's five rules into an event log; hover an event to see which source rows it came from |
| 3rdRisk | `#keten` | Supplier network with sub-processors; show concentration risk (three suppliers on one host) or simulate an incident; click a supplier for its profile. Plus an AI document-scan animation in the AI tabs |

On phones the KNIME, Process Science and 3rdRisk diagrams become swipeable canvases.
Animations pause when off-screen.

## 4. QA switch

Append `?qa` to any URL to render the finished state (no reveal, no scrub, no
autoplay; interactive visuals show their end result). Add `&y=1800` to shift the page to an offset, for headless screenshots.

---

## 5. Before this goes live

1. **Form endpoint.** Contact and nieuwsbrief post to a placeholder
   (`REPLACE-WITH-REAL-FORM-ID`). Until replaced, the form shows a message with the mail address.
2. ~~**"Plan een meeting"** opens an e-mail.~~ Done: `maak-een-afspraak.html`
   embeds the Microsoft Bookings agenda, and every conversational CTA points at it.
   The services offered in that agenda are still the old ones and need rebuilding.
3. **Legal pages.** Privacyverklaring and Juridisch link to the current WordPress
   URLs. Carry those texts over before switching DNS, or those links break.
4. **Self-host the fonts** (Google Fonts CDN sends visitor IPs to Google).
5. **Analytics.** GA4 (`G-JRHR8V3TPN`) loads on the WordPress site without consent,
   as do Google Fonts and reCAPTCHA. Either add a consent banner or drop the trackers —
   the choice is written up in `Privacy_en_cookies_onderbouwing.md` at the repo root.
6. **Redirects.** `_redirects` maps the old WordPress paths. Check against Search Console.
7. **Exclude `_src/` and `_partials/`** from the deploy.
8. **Proof strip.** Removed from the hero (23 Sep 2026) because it held nothing but
   placeholders. The `.proof` styles are still in section 09 of `css/conify.css`, so
   a strip with real figures and partner badges can go back in when they exist.
9. **Partner requirements.** The KNIME partner document asks for co-branding, a
   partner badge, social proof and a tracked download link. None of those assets
   exist yet; the download link points to knime.com.

---

## 6. Open items: decisions to confirm

**Claims to verify with the vendors**

- *KNIME: "150+ van de Forbes 500".* Wording from the source. "Forbes 500" is
  unusual (Fortune 500 or Forbes Global 2000 are the common lists). Confirm the exact figure and list.
- *Diligent: "~75% van de Fortune 500".* From the source. Confirm with Diligent.
- *ACL: "10+ mln records".* Rendering of "tientallen miljoenen records".
- *Added with the interactive visuals (from the vendor sites, September 2026):*
  KNIME "300+ connectoren", "14.000+ oplossingen op de Community Hub", Business Hub
  "ISO 27001-gecertificeerd en AVG-compliant", AI Gateway, and the Forrester TEI figure
  "453% ROI, terugverdientijd onder zes maanden" (commissioned by KNIME; check the
  citation rules). Diligent "koppelingen naar meer dan 100 externe bronnen". ACL AI
  Studio (launched July 2025) and its four capabilities. Process Science "Power BI, Qlik
  Sense en Tableau", ISO 27001. Evidant founded 2006, Laguna Hills, delivers to Celonis,
  Signavio and Power BI.
- *K-AI in the KNIME demo* is shown building a workflow from a question. That matches
  how KNIME presents K-AI, but the six-node example itself is ours.

**Positioning (Conify vs. Coney Solutions)**

- *KNIME services.* The partner doc lists "Data engineering & analytics consultancy".
  Consultancy belongs to Coney Solutions, so it is framed here as
  **"Architectuur & best practices"** for KNIME. Confirm.
- *Implementatie page.* The "Ondersteuning" areas (controls & risk, audit management,
  process mining) are kept, but framed around the tools. They still sit close to Coney's services.
- *Over ons.* "GRC-consultants" became "GRC-specialisten", and the sister-company
  card states the split: Conify = software, implementation, tool training; Coney = consultancy.

**Removed as outdated**

- dab AnalyticSuite, dab Nexus, Precisely Data360 Analyze and Power Automate
  Process Mining (Implementatie, Academy, Use cases). Implementation and training now list the current lineup.
- "Tijdens de coronacrisis…" and the classroom locations (Halfweg, Eindhoven,
  Zellik); the office has moved to Haarlem. Send the current list to add them back.
- Old Process Science "Gratis uitproberen" and Diligent "Bekijk de productsheet"
  buttons: no link or file available.

**Source problems handled**

- *Audit & Control Management.* The live "Hoe werken deze oplossingen samen?"
  text is a copy-paste of the Risk & Security page. The page uses the correct
  audit/controls text instead. The empty "Wat kan je ermee doen / Hoe ziet dat
  eruit / Wat levert dit op" headings were left out.
- *Evident vs. Evidant.* Evidant is used everywhere.

**New copy to approve** (Apple-style headlines; body copy stays close to source)

"Operate. Comply. Innovate." · "Waarom KNIME." · "Van laptop tot productie." ·
"Herkenbare uitdagingen. Opgelost." · "Waar Conify het verschil maakt." ·
"Zo ga je van start." · "Gemaakt door experts die de industrie kennen." ·
"Kies je oplossingen. Breid uit wanneer je wilt." · "Niet een steekproef. De hele populatie." ·
"Alles wat een analyse nodig heeft." · "Rapportages laten zien wát er gebeurt. Process mining laat zien hóe." ·
"De gecontroleerde brug tussen systeemdata en inzicht." · "Samen sterker." ·
"Los sterk. Samen een geheel." · "Meer dan software." · "Take control."

**3rdRisk (added 15 September 2026)**

- *Partner status.* The page assumes Conify sells and implements 3rdRisk. 3rdRisk has
  been part of Diligent since 14 January 2026; confirm whether licences run through
  the existing Diligent partnership or a separate agreement.
- *Who implements.* 3rdRisk promises a 10-day implementation and says it does most of
  the work. The page positions Conify as the partner that advises, integrates, trains
  and supports "samen met" the vendor. Adjust if Conify does the full implementation.
- *Overlap with Diligent One.* Diligent One has its own Third Party Manager,
  Third-Party Risk Intel and IT Vendor Risk Management modules. The site links them to
  3rdRisk and says "Conify helpt je kiezen". Agree internally when you recommend which.
- *Vendor claims to verify:* 10 days to go-live, 60+ due-diligence templates, 30+
  frameworks, 40+ integrations, subcontractors tracked "tot 99 niveaus", and "Leader in
  the 2026 Gartner Magic Quadrant for Third-Party Risk Management Tools". Gartner has
  strict citation rules; the footnote carries the standard disclaimer, but check the
  exact wording with 3rdRisk or Diligent before launch.
- *Not used:* 3rdRisk's customer logos (ING, PostNL, HEMA and others) and user counts.
  They are 3rdRisk's references, not Conify's, and the figures differ between pages.
- *Spelling.* The brand is written "3rdRisk" everywhere; URL is `3rdrisk.html`.
- *Identity colour* is violet (`--p-3rdrisk`). The "Nieuw" label sits on the
  Technologie chapter nav; remove it after a few months.

**Implementation and training promises (added 21 September 2026)**

- *"Implementatie inbegrepen"* — **settled.** Implementation is a separate, optional
  service in the size the client chooses, worded that way on the homepage tile, in
  `_partials/included.html` and across the Implementatie page.
- *Key-user training is presented as part of implementation* (homepage steps and product
  blocks). Confirm it is part of the standard offer.
- *3rdRisk.* Its own "Aan de slag" timeline says the vendor does most of the work in 10 days;
  the new block says Conify implements. Align the two once the partner model is clear.
- *Training formats* shown (classroom, in-company, online, on-the-job) come from the current
  Academy page. Process Science, Evidant and 3rdRisk have no named course yet, so their
  product pages link to "Training op maat".

**Illustrative content**

- The renders, mini dashboards and figures inside them (94%, 48.210 cases,
  58 records, run 2419 …) are schematic examples, flagged in the footnotes.
  Replace with real (anonymised) screenshots or figures if partners provide them.

**Still to supply**

Partner logos and badges, client references or testimonials,
legal texts, the scheduling link, and the English version (`/en/`).

## Versions: what goes live, and what is parked

`_partials/build.py` has one line that decides which version is built:

```python
VERSION = (1, 0)
```

Finished work that is held back stays in `_src/`, wrapped in a marker, so
nothing is lost and nothing has to be copied to a second folder:

```html
<!--since:1.1 hero-film-->  ... built from version 1.1 onwards ... <!--/since:1.1-->
<!--until:1.1 hero-plain--> ... built before version 1.1 ...      <!--/until:1.1-->
```

Raise `VERSION` to `(1, 1)` and every `since:1.1` block joins the site while the
`until:1.1` stand-ins drop out. `BACKLOG.md` (repository root) lists what is
parked and why.

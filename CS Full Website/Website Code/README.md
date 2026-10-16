# Coney Solutions — website (built on the Conify system)

A static rebuild of coneysolutions.nl. Plain HTML, one stylesheet, two scripts,
no framework. It deploys to Cloudflare Pages or Netlify by dropping this folder in, or onto the
existing WordPress as the "Coney Site" plugin (see §2).

Structure, components and interaction patterns come from the new Conify site
(`C Full Website/Website Code`), which follows apple.com. Colour, voice and
content are Coney's: navy and white, red as the main accent, orange as the
backup accent, the red-to-orange gradient as the signature, Montserrat and
IBM Plex Sans, Dutch copy, and a consultancy story instead of a software story.

Built 22 September 2026. Earlier Coney drafts (`Draft Full Website`, `Full Website`,
`Website v2`) were used as reference only.

---

## 1. What is in here

```
Website Code/
├── index.html … 404.html ……… 17 built pages (do not hand-edit, see §2)
├── css/coney.css ………………… the whole design system
├── js/coney.js ………………… all behaviour (nav, rail, galleries, tabs, sheets, forms)
├── js/viz.js ……………………… the interactive visuals and the scan
├── assets/ ………………………… logos, client logos, icons
├── _src/ ………………………………… page sources: THIS is what you edit
├── _partials/ ……………………… header, footer, icons, renders, lineups, visuals, build scripts
├── _redirects, _headers, robots.txt, sitemap.xml (generated)
```

**Pages**

| Page | File | What it does |
|---|---|---|
| Home | `index.html` | Hero, featured slot (the scan), client marquee, the "kennisoverdracht" promise, expertise tiles, gallery, audiences, testimonial, two organisations |
| Diensten | `diensten.html` | Expertise lineup, the three ways of working compared, how it fits together, audiences (tabs with deep links) |
| Data-analyse | `data-analyse.html` | Expertise page + visual *steekproef vs volledige populatie* |
| Process mining | `process-mining.html` | Expertise page + visual *ontwerp vs werkelijkheid*, event log, DMAIC |
| Data-driven GRC | `data-driven-grc.html` | Expertise page + visual *toets per kwartaal vs continuous monitoring*, Vista Point |
| Academy | `academy.html` | Trainings, workshops, way of training, trainers; tool training routed to Conify |
| Consultancy | `consultancy.html` | Way of working: a defined project |
| Adviespartner | `adviespartner.html` | Way of working + visual *losse projecten vs vaste partner* |
| Analyticspartner | `analyticspartner.html` | Way of working + visual *inzet die meebeweegt* |
| Hoe wij werken | `aanpak.html` | "Geen detacheerder": visual *kennisoverdracht over 26 weken*, insourcing/co-sourcing, data handling |
| Cases | `cases.html` | Hero with the drifting case marquee, Shurgard story + six recurring assignments as sheets (deep links: `cases.html#migration-analytics`) |
| Over ons | `over-ons.html` | DNA, timeline 2005–now, team, sister company |
| Werken bij | `werken-bij.html` | Culture + two vacancies as sheets + open application |
| Contact | `contact.html` | Form (with topic), plan-a-call, scan, Conify route, newsletter |
| Datavolwassenheidsscan | `scan.html` | Seven questions → level on five dimensions, advice, first steps; result pre-fills the contact form |
| Privacyverklaring | `privacy.html` | Draft, see §5 |
| 404 | `404.html` | "Niet in de populatie." |

**Information architecture.** Two axes, both in the Diensten flyout:
*what* (Data-analyse, Process mining, Data-driven GRC, Academy; from the positioning
brief) and *how* (Consultancy, Adviespartner, Analyticspartner; from Vince's T1 content).
Every expertise page ends with the same "Samenwerken + Academy" panel, so the two axes
always meet.

---

## 2. How to change something

```bash
python3 _partials/build.py
```

The build stamps header, footer and partials into every page, writes `sitemap.xml`,
strips HTML comments from the output, and **checks every internal link and #anchor**.
A broken link stops the build with a list of what is wrong.

- **Page copy** → the file in `_src/`, then build.
- **Nav, flyouts, mobile menu** → `_partials/header.html`.
- **Footer** → `_partials/footer.html`.
- **A render** (the app-window visuals of our work) → `_partials/renders/<name>.html`
  (`analytics`, `process`, `grc`, `academy`, `report`). One change updates every page that uses it.
- **A lineup card** → `_partials/lineup/<name>.html`.
- **"Samenwerken + Academy" panel** on the expertise pages → `_partials/samenwerken.html`
  (each page passes `service`, `service_lc`, `academy` (anchor) and `academy_text`).
- **"Software nodig?" band** → `_partials/conify.html` (each page passes `what`).
- **Two organisations block** → `_partials/orgs.html`. **Client marquee** → `_partials/clients.html`.
  **Testimonial** → `_partials/quote.html`. **Closing block** → `_partials/cta.html`.
- **The featured tile under the homepage hero** → `featured:` in the meta block of
  `_src/index.html`: `scan`, `workshop`, `analytics`, `process`, `grc`, or empty to switch it
  off. The matching regular tile disappears so nothing shows twice. Copy lives in
  `_partials/featured/<name>.html`. The line above the title (`feat__badge`) is a kicker with
  a short accent rule, not a chip: it takes a campaign line ("Webinar · 8 oktober") as easily
  as "Nieuw · twee minuten".
- **The case names drifting past the Cases hero** → `_partials/cases-marquee.html`. Decorative
  (`aria-hidden`), so every name on it must also appear as real text elsewhere on the site.
  Each row holds its items twice; keep both copies identical.
- **An interactive visual** → markup in `_partials/viz/<name>.html`, data and behaviour in
  `js/viz.js` (one module each; the data sits at the top of each module). Styles: section 29
  of `css/coney.css`.
- **The scan** → questions, levels and advice are the JSON block in `_src/scan.html`; the
  logic is module `scan` in `js/viz.js`. `scan.html?scan=demo` shows an example result.
- **Colours, sizes, spacing** → the token block at the top of `css/coney.css`.

Page settings (in the `<!--meta … -->` block): `title`, `desc`, `slug`, `nav` (current
menu item), `body` (classes; `has-ln` for a local nav, `s-analytics` / `s-process` /
`s-grc` / `s-academy` / `s-partner` for the page colour), `crumbs`, `noindex`, `base`.
A `<!--notes … -->` block adds footnotes to the footer.

**One page as a single file** (for mailing or previewing without a server):

```bash
python3 _partials/standalone.py            # every page -> _standalone/
python3 _partials/standalone.py index | pbcopy
```

**Local preview:** the `coney-site` entry in `.claude/launch.json` serves this folder on port 4322.
The build stamps `?v=<timestamp>` on the stylesheet and the scripts, so the preview never serves
a stale one. WordPress ignores it and enqueues its own versioned URLs.

**WordPress** (staging: stage1.coneysolutions.nl, same approach as Conify):

```bash
python3 _partials/wordpress.py     # -> ../WordPress/coney-site.zip
```

This builds the site, then packs every page (plus the 404 and a text-page template) into a
plugin, "Coney Site", with a setup screen (admin menu → Coney Site) that connects all pages in
one click and undoes it just as easily. Status and install steps: `../WordPress/INSTALL.md`.

- **Hand-written PHP**: `_partials/wordpress/` (`coney-site.php` front end, `includes/admin.php`
  setup screen). **Generated**: one template per page, and `includes/data.php` (slugs, SEO texts,
  redirects, form slots) from the tables at the top of `_partials/wordpress.py`.
- **WordPress-only CSS** (admin bar, Gravity Forms in the Coney look): `css/wordpress.css`.
- **Forms**: `<!--wp:form contact-->…<!--/wp:form-->` in a page marks a spot that becomes the
  Gravity Form chosen on the setup screen. The build keeps these markers in its output.
- **Text pages** (privacy, algemene voorwaarden, thank-you pages): template "Coney – Tekstpagina",
  designed in `_src/tekstpagina.html`; title and text come from the WordPress page itself.
  In WordPress, links to `privacy.html` go to the existing /privacy-policy/ page (`ALIASES`).
- **Old addresses**: `_partials/redirects.csv` (semicolon-separated, opens in Excel/Numbers) lists
  every old page, post and archive with its fate: `redirect` → Target (`page#anchor`, `index`,
  or a full `https://www.conify.nl/…` address for old software pages), `keep (text page)`, or
  handled by the page setup. Change a line, rebuild, upload; switch on under Coney Site → 5.
- **Checks**: with PHP installed, every build syntax-checks the PHP and runs
  `_partials/wordpress-tests/smoke.php` (125 checks).

---

## 3. The design

The Conify component set carries over one to one: translucent global nav with flyouts
and a blurred page, local nav that becomes a rail on the left from 1100px, full-bleed
homepage tiles, product-hero with a scaling render, highlights galleries with play/pause,
scrub text, feature cards that open sheets, segmented controls, lineups, footer directory.

**October 2026:** the refinements made on conify.nl since September came over, in Coney
colours: tiles are shorter and run to the edges of the screen with the render sitting inside
them instead of bleeding off the bottom, the featured tile is centred with a kicker instead of
a pulsing chip, lineup items are cards with their spec lines left-aligned, highlight cards are
narrower, a segmented control that does not fit now scrolls from its first tab, and a checklist
survives a link in its text. Not taken over: the hero film, the delivered product visuals and
the agenda band, which are Conify's own.

What changed for Coney:

| | Conify | Coney Solutions |
|---|---|---|
| Accent | Yellow | Red `#b8131a` (main), orange `#f37837` (backup), red→orange gradient |
| Accent text | One colour | Theme-aware: `--p` resolves to a text-safe variant on light (`--p-lt`) and on dark (`--p-dk`), so red never sits as text on navy and orange never as text on white |
| Identity colours | One per software product | One per service, all taken from the gradient: analytics coral, process orange, GRC red, academy amber |
| Renders | Screens of the vendors' products | Schematic screens of **our work**: an analysis, a process map, a control monitor, a workshop, a report |
| Signature pieces | "Implementatie inbegrepen" | "Kennis blijft bij jouw team": the journey tile, the kt-pill, the Samenwerken panel, the Aanpak visual |
| Routing | Sister company in the flyout | A "Software nodig?" band, the two-organisations block, the flyout, the mobile menu and a footer column |
| Extra | Keuzehulp (product match) | Datavolwassenheidsscan (maturity level + advice) |

**Interactive visuals.** Each starts by itself when it scrolls into view, then hands
control to the visitor. All data is fictional and labelled as such.

| Page | Visual | What it shows |
|---|---|---|
| Data-analyse | `population` | 1.440 payments. A sample of 25 finds nothing; the full population finds 39 exceptions in four tests (€ 184.620, the same figure as in the render). Click a test to see its exceptions |
| Process mining | `conformance` | The designed purchase-to-pay flow, then the real one: five deviations appear (skipped approval, invoice before order, changed after approval, segregation of duties, double payment). Click one for cases, risk and the control that should have caught it |
| Data-driven GRC | `monitor` | One quarter, four controls, six incidents. The quarterly test finds 2 of 6 after 64 days and leaves € 68.320 unnoticed; continuous monitoring flags all six within a day, with a live feed |
| Adviespartner | `partner` | 24 months: loose projects (ramp-up every time, knowledge leaves) versus a fixed partner (knowledge keeps growing, five signals raised proactively) |
| Analyticspartner | `flex` | Twelve months of effort per month; switch on year-end close, a migration, the auditor's interim audit or new regulation and watch effort and "analyses in production" move |
| Aanpak | `transfer` | 26 weeks: our effort goes down, the team's independence goes up; insourcing vs co-sourcing shows where the work happens |

## 4. QA switch

Append `?qa` to any URL for the finished state (no reveals, no scrub, visuals at their
end result); add `&y=1800` to shift the page for headless screenshots.
Motion is skipped under `prefers-reduced-motion`.

---

## 5. Before this goes live

1. **Form endpoint.** Contact and newsletter post to `REPLACE-WITH-REAL-FORM-ID`
   (Formspree). Until replaced, submitting shows the e-mail address. The contact form
   is the target of every CTA on the site, so this is the first launch blocker.
2. **Booking link.** "Plan een gesprek" opens an e-mail. Replace with a real calendar
   link (cal.com, Calendly, HubSpot) — the evaluation's advice.
3. **Privacy statement.** `privacy.html` is a draft written for what this site does
   (forms, no cookies, no analytics). Fill in the KvK number and the form service, and
   have it checked. Update it when analytics or a booking tool is added.
4. **Analytics.** None installed. The scan already sends events to Plausible if it is
   present (`scan_start`, `scan_step`, `scan_result`, `scan_contact`); Plausible is
   cookie-free, so no banner is needed.
5. **Self-host the fonts** (the Google Fonts CDN sends visitor IPs to Google).
6. **Redirects.** `_redirects` maps the old WordPress paths that are known. Check it
   against Search Console before switching DNS.
7. **Leave `_src/`, `_partials/` and `README.md` out of the deploy** (or accept them as
   harmless; `robots.txt` disallows the folders).
8. **WordPress route.** On WordPress the forms are Gravity Forms (#1 contact, #55 newsletter),
   so points 1 and 3 above apply to the static route only. Approve `_partials/redirects.csv`
   and switch on Coney Site → 5 before going live.

---

## 6. Open items: decisions to confirm

**Positioning (the one decision that shaped the content)**

- *Software on the Coney site.* Vince's T1 copy mentions "selecteren en implementeren van
  software", "software-inrichtingen" and tool-named trainings. Following the positioning
  brief (all software, implementation and tool training via Conify), these were changed to
  **"advies bij de keuze voor software"** and every tool intent is routed to Conify. Tool
  names appear only where the site sends people to Conify (Academy card, Conify band).
  If Coney should keep implementing software itself, change `_partials/conify.html`,
  the Consultancy and Adviespartner copy, and the Academy tool-training card.
- *GRC Consultant vacancy.* The source text is about demos and implementations, which is
  Conify work. The vacancy is presented as a joint role ("Coney Solutions en Conify").
  Confirm, or move it to conify.nl.
- *Slugs are Dutch* (`diensten`, `aanpak`, `over-ons`), in line with Conify and the old
  site, not the English slugs proposed in the July build plan.

**Copy used and changed**

- Vince's T1 texts for Consultancy, Adviespartner, Analyticspartner and Trainingen are used
  nearly verbatim; changes: the software lines above, "Consultency" → "Consultancy",
  "Evident" → "Evidant". On the homepage his hero intro is kept minus its last sentence
  ("…vanuit een risk- en controlframework…"), and "Wat wij doen" condenses his three
  paragraphs into one scrub text; the subscription model from paragraph 2 lives on the
  partner pages. Put the full texts back in `_src/index.html` if preferred.
- The testimonial is kept in English (Benoit Bohy's own words); only an apostrophe was added
  ("team's").
- New headlines to approve: "Datagedreven in control." (Vince) · "Geen detacheerder. Een
  kennisoverdracht." · "Niet een steekproef. De hele populatie." · "Zie hoe je processen écht
  lopen." · "Van ad-hoc naar continuous." · "Eén vraagstuk. Een helder resultaat." · "Een
  partner die je organisatie kent." · "Analytics die blijft meegroeien." · "Learn & apply." ·
  "Data als meetlat voor kwaliteit." · "Niet in de populatie." (404)

**Facts to confirm**

- *20+ jaar data-analyse, 10+ jaar process mining* (from the old site: "ruim 10 jaar
  ervaring met process mining"), *circa 10 personen* (Coney and Conify together).
- *Timeline:* 2009 reseller of ACL/Diligent, 2019 split, 2021 Conify label, 2023 Conify
  Technology B.V. — taken from the current Over ons page.
- *"Vista Point" (2005)* as the name of the monitoring approach — from the old use-case page.
- *Data handling on Aanpak* ("afgeschermde cliëntomgevingen per opdrachtgever", data stays
  in your environment with co-sourcing, coaching without seeing the data, agreements in the
  work plan). Built from existing site copy; confirm, and add certifications (ISO 27001?)
  and professional credentials (RA, RE, CISA, IIA/NBA memberships) if they exist — the
  evaluation calls this the strongest missing trust signal.
- *Shurgard story* on Cases is written strictly from the testimonial. Ask Shurgard for one
  or two numbers and a sign-off to make it a proper case.

**Placeholders and illustrative content**

- *Opdrachten per way of working.* Vince left "Voorbeeld van opdrachten" empty. Consultancy
  shows the recurring assignment types (linked to Cases) and the partner pages describe what
  a partner works on. Replace with 3–5 real (anonymised) assignments when available.
- *Team and trainers* show first names and initials only (Marco Hill, Vince, Bart, Nova,
  Felix, Erik). Add surnames, roles, photos and short bios.
- *Renders and visuals* are schematic with fictional figures, flagged in the footnotes.
- *Client logos:* Rabobank, Shurgard, Centric (cleared). The marquee mixes them with sector
  names. Add more logos in `_partials/clients.html` (both lists).
- *LinkedIn:* no link yet (the evaluation recommends it). Add the company page URL to the
  footer when known.
- *Classroom locations* are left out (the office moved to Haarlem).

**Later**

- English version under `/en/` once the Dutch copy is approved (translate the improved copy).
- A small knowledge/blog section for SEO (evaluation §5.2).
- Open Academy dates with registration (put the date in `featured/workshop.html` and switch
  `featured:` to `workshop`).

# Coney Solutions: rebrand draft (third version)

Draft of the rebrand in `CS Rebrand - Notities Joris.pdf`, built on the live-content site.
Not live, not uploaded. Build with `python3 _partials/build.py`; preview via launch
config `coney-rebrand-draft` (port 4324); plugin via `python3 _partials/wordpress.py`
(writes to `../WordPress (rebrand draft)/`, never over the live-content zip).

What changed against the live-content version:
- Diensten = Advies, Realisatie, Training (`advies`, `realisatie`, `training`) and
  processmining.nu (external, brand purple `#8b3dff`).
- All software pages and Implementatie ondersteuning removed; the plugin redirects
  those addresses to conify.nl, and /academy/ to /training/.
- Homepage, Diensten, Over ons and Hoe wij werken rewritten (positioning, mission,
  20+ years, Conify as sister company).
- Open: real use-case results (marked `.todo`), more client logos, the Conify
  conify.nl targets in `_partials/redirects.csv` need checking, and the new
  pages must be connected in WordPress (the plugin creates them).

---

# Coney Solutions — the live content, in the new design

The pages that are on www.coneysolutions.nl today, rebuilt in the design system
of the new Conify site. Same pages, same URLs, same words; a new skin. Plain
HTML, one stylesheet, two scripts, no framework. It deploys as a static site, or
onto the existing WordPress as the "Coney Site" plugin (§2).

Built 19 October 2026 from the live site as it stood that day.

> **The other version.** A Coney site with newly written content (new page
> structure, new copy, a datavolwassenheidsscan) was built in September and is
> parked, whole, in `../Website Code (nieuwe content)/` — see the `PARKED.md`
> there. It is also in git: branch `coney-nieuwe-content`, tag
> `coney-1.0.20261016.1657`. Nothing in this folder depends on it.

---

## 1. What is in here

```
Website Code/
├── index.html … 404.html ……… 29 built pages (do not hand-edit, see §2)
├── css/coney.css ………………… the whole design system
├── js/coney.js ………………… all behaviour (nav, rail, galleries, tabs, sheets, forms)
├── js/viz.js ……………………… the two interactive visuals
├── assets/ ………………………… logos, client logos, icons
├── _src/ ………………………………… page sources: THIS is what you edit
├── _partials/ ……………………… header, footer, icons, renders, visuals, build scripts
├── _redirects, _headers, robots.txt, sitemap.xml (generated)
```

**Pages** — every one has the same address as it has today.

| Page | URL | Comes from |
|---|---|---|
| Home | `/` | the live homepage; hero in the Conify shape (tagline, headline, one paragraph, one button) |
| Services | `/services/` | Advanced Analytics, onze diensten, implementatie, consultancy, use cases |
| Audit Management | `/audit-management/` | use case |
| Control Monitoring met Process Mining | `/control-monitoring-met-process-mining/` | use case + the *ontworpen vs werkelijk* visual |
| Control & Risk Monitoring | `/control-risk-monitoring/` | use case + the *kwartaal vs doorlopend* visual |
| Migration Analytics | `/migration-analytics/` | use case + werkwijze in drie stappen |
| Procesverbetering | `/procesverbetering/` | use case + DMAIC |
| Transfer Pricing Analytics | `/transfer-pricing-analytics/` | use case + werkplan en uitkomsten |
| Implementatie ondersteuning | `/implementatie-ondersteuning/` | Data360 Analyze, Power Automate Process Mining |
| Software | `/software/` | de vier oplossingen |
| KNIME | `/software/knime/` | product page |
| Diligent One Platform | `/software/diligent-one-platform/` | product page |
| ACL Analytics | `/software/diligent-one-platform/acl-analytics/` | product page |
| Audit & Controls Management | `/software/diligent-one-platform/audit-controls-management/` | product page |
| Compliance & Ethics | `/software/diligent-one-platform/compliance-ethics/` | product page |
| Risk & Security Management | `/software/diligent-one-platform/risk-security-management/` | product page |
| Evidant | `/software/evidant/` | product page |
| Process Science | `/software/process-science/` | product page |
| Academy | `/academy/` | trainingen & workshops |
| Over ons | `/over-ons/` | DNA + geschiedenis als tijdlijn |
| Hoe wij werken | `/hoe-wij-werken/` | insourcing en co-sourcing |
| Vacatures | `/vacatures/` | |
| Open sollicitatie | `/open-sollicitatie/` | formulier (#47) |
| Contact | `/contact/` | contactgegevens + formulier (#1) |
| Maak een afspraak | `/maak-een-afspraak/` | de Bookings-agenda |
| Nieuwsbrief | `/nieuwsbrief/` | formulier (#55) |
| Resources | `/resources/` | de vijf downloads |
| Privacyverklaring | `/privacy-policy/` | tekst uit WordPress |
| Algemene voorwaarden | `/algemene-voorwaarden/` | tekst uit WordPress |
| 404 | — | |

**Left exactly as it is**, on the current Astra/Beaver Builder theme: the 53 blog
and news posts with their archives, the ~45 thank-you, download, demo-request,
inschrijving and offerte pages, `/events/` (empty), and the two old vacancy
pages. `_partials/redirects.csv` lists all 153 addresses with what happened to
each one.

---

## 2. How to change something

Edit `_src/` or `_partials/`, then:

```bash
python3 _partials/build.py
```

Every page in `_src/` becomes a page in the root. The build checks that every
internal link and anchor resolves, writes `sitemap.xml`, and stops on a mistake.

A page source starts with a metadata block:

    <!--meta
    title:  Services - Coney Solutions
    desc:   One sentence for search results and link previews.
    slug:   services
    nav:    services        # which top-level nav item is "current"
    body:   page
    crumbs: Services=services.html > Audit Management
    noindex: yes            # keep out of sitemap.xml
    -->

Where things live:

- **Page copy** → `_src/<page>.html`.
- **Nav, flyouts, mobile menu** → `_partials/header.html`.
- **Footer** → `_partials/footer.html`. **Closing block** → `_partials/cta.html`.
- **Client logos** → `_partials/clients.html`. **Testimonial** → `_partials/quote.html`.
- **The Conify block** → `_partials/conify.html`; each page passes its own
  `heading`, `text` and `url`, which are the live site's own sentences.
- **A render** (the schematic app windows) → `_partials/renders/<name>.html`.
- **An interactive visual** → markup in `_partials/viz/`, behaviour in `js/viz.js`.
- **Logos** → `assets/logos/` (vendors) and `assets/clients/`.
- **Colours, sizes, spacing** → the token block at the top of `css/coney.css`.
- **Anything else visual** → `css/coney.css`, numbered sections.

**One page as a single file** (for mailing or previewing without a server):

```bash
python3 _partials/standalone.py index | pbcopy
```

**Local preview:** the `coney-site` entry in `.claude/launch.json` serves this
folder on port 4322. The build stamps `?v=<timestamp>` on the stylesheet and the
scripts so the preview never serves a stale one.

### WordPress

```bash
python3 _partials/wordpress.py     # -> ../WordPress/coney-site.zip
```

This builds the site, then packs every page into the plugin "Coney Site", with a
setup screen (admin menu → Coney Site). Status and install steps:
`../WordPress/INSTALL.md`.

What is different from the September version of the plugin:

- **Every page already exists in WordPress.** The setup screen connects all 29 to
  their own page and never creates one. Child pages (`software/knime`) are
  found by their full path.
- **No redirects.** Nothing moved, so sections 3 and 5 of the setup screen have
  nothing to do. `redirects.csv` is now an inventory, not a redirect list.
- **Three form slots:** contact (#1), nieuwsbrief (#55) and open sollicitatie
  (#47), each on its own page.
- **Titles and descriptions** are written into Yoast as before, and the old ones
  are kept for Undo. Where the live page already had a description, that text is
  used; most pages had none.

Checks: with PHP installed, every build syntax-checks the PHP and runs
`_partials/wordpress-tests/smoke.php` (170 checks against a small stand-in for
WordPress, including the nested software pages).

---

## 3. The design

The component set of the new Conify site, in Coney's colours: translucent global
nav with flyouts and a blurred page, full-bleed homepage tiles, product heroes,
cards, checklists, a timeline, the closing block, the footer directory. Navy and
white, red `#b8131a` as the main accent, orange `#f37837` as the backup, the
red-to-orange gradient as the signature, Montserrat and IBM Plex Sans.

The homepage hero has the same shape and proportions as the one on conify.nl:
a tagline, the headline, one paragraph and one button, centred in a tile of
`clamp(460px,44vw,600px)`. Nothing sits under it — no figures strip and no
product windows. The tagline is "transformeren · analyseren · overdragen", set like Conify's
"operate · comply · innovate"; on
navy it takes the orange accent (4.8:1), because red would not carry there.

The menu is the live one: **Diensten**, **Over ons** and **Contact**, plus the
appointment button. The two dropdowns hold what the live dropdowns hold
(Services / Software / Academy and Over Coney Solutions / Hoe wij werken /
Vacatures); the flyout's other columns list the pages that sit under Services
and Software, which those two overview pages link to anyway.

Accent text is theme-aware: `--p` resolves to a text-safe variant on light
grounds (`--p-lt`) and on dark ones (`--p-dk`), so red never sits as text on navy
and orange never as text on white.

Two interactive visuals carry over, each on the page whose text it illustrates:

| Page | Visual | What it shows |
|---|---|---|
| Control Monitoring met Process Mining | `conformance` | the designed purchase-to-pay flow, then the real one, with five deviations |
| Control & Risk Monitoring | `monitor` | a quarter tested once versus monitored daily |

Their data is fictional and labelled as such in the page footnotes.

**Where this version differs from the live page, on purpose:**

- The three sub-brand logos on the homepage (Csol Services, PM ondersteuning,
  Academy) make way for the design's own renders.
- The timeline on Over ons was a tall image; it is now the design's timeline
  component with the same six paragraphs. The image is kept in
  `assets/img/tijdlijn.png` if you want it back.
- The contact page leads with the agenda, in a red band, the way conify.nl's
  contact page does. The form is the alternative below it.
- **The live site's photos are not used.** They are stock images (Unsplash,
  Pexels) and a few vendor screenshots; in the plugin they would be dead weight,
  and on the pages they said nothing the text did not. Every place that had one
  now shows one of the site's own renders (the schematic app windows in
  `_partials/renders/`), or, on the Resources cards, an icon on a tinted ground.
  The photos are in the git history if you want one back.
- The Academy and Hoe wij werken heroes have no visual at all: the renders there
  illustrated nothing on those pages.
- Three typos in the live copy were fixed: "Integratie mat krachtige analyses"
  → "met", "Evident" → "Evidant" and "ACL Anlaytics" → "ACL Analytics" on the
  Academy page, and "team**s** core competency" → "team's" in the Shurgard quote.
- The software pages address the reader as "u" ("Wilt u meer inzicht…") while
  the rest of the site says "je". That is how it reads live; worth making
  consistent at some point.

---

## 4. QA switch

Append `?qa` to any URL for the finished state (no reveals, no scrub, visuals at
their end result); add `&y=1800` to shift the page for headless screenshots.
Motion is skipped under `prefers-reduced-motion`.

---

## 5. Open items

1. **Form endpoint, static route only.** The three forms post to
   `REPLACE-WITH-REAL-FORM-ID` (Formspree); until that is filled in, submitting
   shows the e-mail address. On WordPress they are Gravity Forms, so this only
   matters if the site ever leaves WordPress.
2. **The CV upload** on Open sollicitatie exists in Gravity Form #47; the static
   form shows a note instead of an upload field.
3. **Outdated privacy text.** The live privacy statement still says "Coney
   Solutions bv en haar handelsnaam Conify" and gives the old Halfweg address,
   while the contact page says Haarlem. The text shown is WordPress's own, so
   fixing it in WordPress fixes it here.
4. **Meta descriptions.** Most live pages had none, so the plugin writes new
   ones. Read them once (`desc:` in each `_src` page) before switching section 4
   of the setup screen on; "Restore the old ones" undoes it.
5. **The blog is untouched**, so a visitor who clicks "Blogs" in the footer
   leaves the new design. Decide later whether posts should follow.
6. **Self-host the fonts** if the site ever leaves WordPress (the Google Fonts
   CDN sends visitor IPs to Google).

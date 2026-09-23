# Coney Solutions — Website Build Plan (plain multi-page HTML + shared CSS)

_How we build the full coneysolutions.nl site. Approach chosen: plain multi-page HTML pages that all import one shared stylesheet and one shared script. No build step, hosts anywhere, easy to brief edits. Files live in `CS Full Website/Website Code/`._

---

## 1. Principles

- **One design system, imported everywhere.** Every page links the same `coney-design-system.css`. Styling comes from tokens/components, not per-page CSS. Change a token once → whole site updates.
- **Identical header & footer on every page.** In plain HTML these are duplicated per file, so we keep one canonical version and propagate any change to all pages (see §4).
- **Consultancy & support positioning.** No software-selling language; every technology/licensing/tool intent routes to Conify via the footer's "two organisations" card (and a homepage "two organisations" section). Software/tooling = Conify.
- **No emojis** — inline line-style SVG icons only.
- **Dutch copy, improved not translated.** Placeholders clearly marked; illustrative stats flagged until real numbers are supplied.
- **Migration-ready.** Keep header/footer/head blocks identical and clearly delimited so a later move to Astro (for blog + English) is mechanical.

---

## 2. Folder structure (inside `Website Code/`)

```
Website Code/
├── index.html                (Home)
├── consultancy.html          (Diensten ▸ Consultancy — repurposed from services.html)
├── advisory-partner.html     (Diensten ▸ Adviespartner)
├── analytics-partner.html    (Diensten ▸ Analyticspartner)
├── training.html              (Diensten ▸ Trainingen — repurposed from academy.html)
├── approach.html             (Aanpak — hoe wij werken)
├── about.html                (Over ons — about, history, Marco)
├── contact.html              (form + details)
├── 404.html
├── _archive/                 (retired T1 pages, not linked/deployed — see §11)
│   ├── advanced-analytics.html
│   ├── process-mining.html
│   └── data-driven-grc.html
├── _redirects                (Netlify/Cloudflare Pages 301s from old slugs)
├── favicon.ico               ← kept at root, browsers request /favicon.ico directly
├── css/
│   └── coney-design-system.css   ← single source of truth (production copy)
├── js/
│   └── coney.js                  ← mobile menu, scroll reveal, tabs, counters
├── assets/
│   ├── img/                      ← photography, illustrations
│   ├── logos/                    ← Coney logo (white + colour), client & partner logos
│   └── icons/                    ← favicon PNG variants, apple-touch-icon
├── sitemap.xml
├── robots.txt
├── _partials/                    ← reference-only, NOT deployed
│   ├── head.html                 ← canonical <head> snippet
│   ├── header.html                ← canonical nav
│   ├── footer.html               ← canonical footer
│   └── header-footer-preview.html ← Phase-0 review page
└── README.md                     ← conventions + how to edit
```

- **File names = URL slugs, in English.** Lowercase, hyphenated (`about.html` → `/about`). Visible nav **labels stay Dutch** (`Over ons`); only the slug is English. This keeps file management in English and makes the later `/en/` migration cleaner. The host serves clean URLs.
- **Relative links** are simple from the root: `css/coney-design-system.css`, `js/coney.js`, `about.html`, etc.
- The **production stylesheet** becomes `Website Code/css/coney-design-system.css` (single source of truth). The copy in `Style Guide/` stays only for the standalone style-guide showcase.

---

## 3. Anatomy of every page

```
<!doctype html> · <html lang="nl">
<head>  → unique <title>, meta description, canonical, Open Graph; link css/coney-design-system.css + fonts
<body>
  [ canonical HEADER/NAV ]             ← identical on every page
  <main>  → page-specific sections built from design-system components
  [ canonical FOOTER ]                 ← identical on every page
  <script src="js/coney.js"></script>
```

Shared behaviour (mobile menu toggle, scroll-reveal, audience tabs, number counters) moves out of inline `<script>` into `js/coney.js`, loaded by all pages.

---

## 4. Keeping shared parts in sync (the one discipline this approach needs)

Because header/footer are copied into each page:

1. `_partials/header.html`, `footer.html`, `head.html` hold the **canonical** versions.
2. Any change to nav/footer is made in the partial first, then propagated to every page in one pass.
3. A verification script checks all pages carry the current shared CSS/JS links and an identical nav/footer block.

This is the deliberate trade-off of plain HTML; it's cheap because I do the propagation. (It's also the exact seam we'd cut when migrating to Astro later.)

---

## 5. Page inventory & priority

_Superseded by the T1 restructure — see §11. Kept here for history._

| # | Page | Source | Notes |
|---|------|--------|-------|
| 1 | Home (`index.html`) | existing draft | convert to external CSS/JS + canonical header/footer |
| 2 | Diensten (`services.html`) | existing draft | same conversion |
| 3 | Advanced Analytics (`advanced-analytics.html`) | existing draft | becomes the template for service pages |
| 4 | Process Mining (`process-mining.html`) | new | from service template |
| 5 | Data-driven GRC (`data-driven-grc.html`) | new | from service template |
| 6 | Academy (`academy.html`) | new | knowledge-sharing framing; tool-training → Conify |
| 7 | Aanpak (`approach.html`) | new | insourcing/co-sourcing, "no long-term detachering" |
| 8 | Over ons (`about.html`) | new | story, DNA, history, Marco cartoon |
| 9 | Contact (`contact.html`) | new | form (Formspree/Netlify) + details + route |
| — | 404 | new | on-brand fallback |

**Primary navigation (header):** Diensten (dropdown) · Aanpak · Over ons · Contact, plus the "Plan een kennismaking" CTA. (A separate _Voor wie_ / audiences page was dropped for now — the audience angle folds into the homepage and service pages instead.)

**Current Diensten dropdown (post-T1):** Consultancy · Adviespartner · Analyticspartner · Trainingen.

_Later phase (triggers Astro migration): Kennis/blog index + article template, Vacatures + vacancy template, English `/en/`._

---

## 6. Build phases

**Phase 0 — Scaffold + header/footer approval.** Create the folder structure; move the production CSS into `css/`; extract shared JS into `js/coney.js`; add favicon + placeholder asset folders; add `README.md`. Build the **canonical header (nav) and footer** as `_partials/header.html` / `footer.html`, and render them in a small `header-footer-preview.html` (imports the shared CSS/JS) so they can be **reviewed and approved first**. Phase 1 does not start until the header and footer are signed off — they're then locked and propagated to every page.

**Phase 1 — Convert the three existing drafts** (Home, Diensten, Advanced Analytics) to the new structure, using the approved header/footer: external CSS/JS, final file names, per-page SEO tags. Lock the service-page template.

**Phase 2 — Remaining service pages:** Process Mining, Data-driven GRC, Academy from the template.

**Phase 3 — Supporting pages:** Aanpak, Over ons, Contact (with working form), 404.

**Phase 4 — Global polish:** per-page `<title>`/meta/OG, `sitemap.xml`, `robots.txt`, favicon, accessibility pass (WCAG AA), responsive QA, full cross-link check, replace placeholders.

**Phase 5 — Deploy:** push to Cloudflare Pages or Netlify; wire the form endpoint and analytics (Plausible/GA4); map old WordPress URLs → new with 301 redirects; go live with WordPress kept as backup one cycle.

Each phase ends with a verification pass and a set of files dropped into `Website Code/`.

---

## 7. Conventions

- **CSS:** use existing tokens/classes; new patterns get added to the design system, not hard-coded per page. Minimal inline styles (layout one-offs only).
- **Icons:** inline SVG, Feather/Lucide style (2px rounded strokes), via the shared icon-chip pattern. No emoji.
- **Accessibility:** `lang="nl"`, semantic landmarks (`header`/`main`/`footer`/`nav`), skip-link, alt text on images, visible focus states, AA contrast (red/orange for accents, not body text).
- **SEO per page:** unique title + meta description, canonical URL, Open Graph image; `hreflang` added at the English phase.
- **Performance:** fonts load from Google CDN during the build; self-host Montserrat + IBM Plex Sans before launch (speed + AVG/GDPR).

---

## 8. Assets & content still needed

- **Coney Solutions logo** — added as PNG in `assets/logos/` (`coney-logo-white.png` for dark backgrounds, `coney-logo-color.png` for light, `coney-icon.png`). Swap for an SVG later for crispness at any size.
- **Client logos:** Shurgard, Centric, Rabobank (cleared for use). Currently rendered as styled text placeholders.
- **Photography / illustrations** for Coney (Marco cartoon is available for Over ons).
- **Real figures** to replace the illustrative, asterisked stats.
- **Form destination** email and any required fields; analytics choice; hosting account.

None of these block building — pages ship with clean placeholders and swap in real assets before launch.

---

## 9. Definition of done (per page)

Renders correctly desktop + mobile · header/footer match canonical · only shared CSS/JS linked · all links resolve · no emoji · unique SEO tags · placeholders marked · accessible landmarks + alt text.

---

## 10. Immediate next step

Phase 0 scaffold + Phase 1 conversion of the Home page. On approval I'll set up the structure and deliver `index.html` wired to the shared CSS/JS as the reference page the rest follow.

---

## 11. T1 restructure (2026-07-23) — executed from `Coney_Solutions_Build_Instructions_T1.docx`

New Diensten IA replacing the original 4 service deep-dives, per Vince Boom's (Conify Technology) source content:

- **Consultancy** (`consultancy.html`, repurposed from `services.html`) — general advice/procesverbetering/automatisering. Folds in Advanced Analytics, Process Mining and Data-driven GRC as an "Expertisegebieden" section rather than dedicated pages.
- **Adviespartner** (`advisory-partner.html`, new) — long-term advisory partnership.
- **Analyticspartner** (`analytics-partner.html`, new) — long-term analytics-building partnership.
- **Trainingen** (`training.html`, repurposed from `academy.html`) — 6 training tracks (incl. named-tool training: KNIME, Diligent One, ACL Analytics, Process Science, Evident) + trainer grid.

**Decisions confirmed with Joris:**
1. Advanced Analytics / Process Mining / Data-driven GRC pages **retired** (moved to `_archive/`, not deleted — the connected folder doesn't permit `rm`; `_redirects` 301s the old slugs to `/consultancy`).
2. Software/tooling language in the new copy (e.g. "implementeren van software", named tools on Trainingen) **kept as Vince wrote it** — accepted that the Coney/Conify line has shifted for this content, even though it sits in tension with the footer's "two organisations" card. Flagged, not silently reconciled.

**Still open (see the source doc §8 for full detail):** real opdracht/training examples (all 4 "Voorbeeld van..." sections are shells), trainer photos/bios for Vince/Bart/Nova/Felix, real client logos for the homepage `.logo-marquee` (Shurgard/Centric/Rabobank currently render as styled text, not image logos), and the real "X kantoren / x jaar" social-proof numbers (`index.html` uses `[[X]]` placeholders, not the literal doc text).

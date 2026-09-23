# Coney Solutions — Website Code

Static, multi-page site. No build step. Every page is plain HTML that links **one** shared stylesheet and **one** shared script. Hosts anywhere; edits are briefed directly.

## Structure

```
Website Code/
├── index.html, consultancy.html, … pages (file name = URL slug, English)
├── _archive/                      retired pages, not linked/deployed (see BUILD-PLAN §11)
├── _redirects                     Netlify/Cloudflare Pages 301s from old slugs
├── favicon.ico                    kept at root — browsers request /favicon.ico directly
├── css/
│   └── coney-design-system.css    single source of truth for all styling
├── js/
│   └── coney.js                   mobile menu, scroll reveal, tabs, counters
├── assets/
│   ├── img/                       photography, illustrations
│   ├── logos/                     Coney logo (white + colour variants), client/partner logos
│   └── icons/                     favicon PNG variants + apple-touch-icon
│       (favicon.svg here is an unused leftover — kept only because the
│       connected folder doesn't allow file deletion; safe to ignore)
├── _partials/                     reference only — NOT deployed
│   ├── head.html                  canonical <head> block
│   ├── header.html                canonical nav
│   ├── footer.html                canonical footer
│   └── header-footer-preview.html Phase-0 review page (paths are ../-relative from here)
└── README.md
```

## The one discipline: keep shared parts in sync

Header and footer are **copied into each page** (plain HTML has no includes). So:

1. `_partials/header.html` and `_partials/footer.html` are the **canonical** versions.
2. Change nav or footer **there first**, then propagate the block to every page in one pass.
3. Per page, mark the active nav item with `aria-current="page"` (and add `.active` for the underline).

This is the deliberate trade-off of plain HTML — and the exact seam we'd cut when migrating to Astro for the blog + English rollout.

## Editing rules

- **Styling comes from tokens/components**, not per-page CSS. Need a new pattern? Add it to `coney-design-system.css`, don't hard-code it in a page. Inline styles only for genuine layout one-offs.
- **Icons:** inline SVG, Feather/Lucide style (2px rounded strokes). **No emoji.**
- **Nav theme:** the header carries `site-nav--dark` when the page hero is dark (navy) and no modifier when the hero is light (white). Text colour and the logo variant (`assets/logos/coney-logo-white.png` vs `coney-logo-color.png`) follow automatically; the bar is transparent over the hero and turns solid white on scroll (`.scrolled`, toggled by `coney.js`).
- **Nav is `position:fixed`**, not sticky — it's removed from layout flow so the hero can run full-bleed behind it (genuinely transparent, not just colour-matched). This means **every page's first section needs enough top padding to clear the nav** (~80px); `.hero` already has this built in. A page whose first section isn't `.hero` must add equivalent top padding or content will render underneath the bar.
- **Copy:** Dutch, `lang="nl"`. Improve thin copy rather than translate as-is.
- **Slugs:** file names / URLs are **English** (`about.html`, `consultancy.html`, `training.html`); visible nav **labels stay Dutch**.
- **Positioning:** consultancy & support only. Any software / licensing / tool intent routes to **Conify** via the footer's "two organisations" card (and a homepage section). Never sell tooling here.
- **Accessibility:** semantic `header`/`main`/`footer`/`nav`, skip-link, alt text, visible focus, AA contrast (red/orange for accents, not body text).
- **Per-page SEO:** unique `<title>`, meta description, canonical URL, OG image (see `_partials/head.html`).

## Placeholders to replace before launch

- Coney Solutions logo is in place (`assets/logos/coney-logo-{white,color}.png`, plus `coney-icon.png`). Swap for an **SVG** later for crispness at any size.
- Client logos: Shurgard, Centric, Rabobank — currently rendered as styled text in the homepage `.logo-marquee`, not image files. Add real logo images to `assets/logos/` when available.
- Real figures for any asterisked/illustrative stats, incl. the homepage social-proof `[[X]]` placeholders ("X kantoren... x jaar").
- "Voorbeeld van opdrachten/trainingen" shells on `consultancy.html`, `advisory-partner.html`, `analytics-partner.html` and `training.html` — need 3–5 real examples each.
- `training.html` trainer grid — Vince, Bart, Nova and Felix need real photos + short bios (currently initials avatars; Marco already has a photo).
- Footer: bezoekadres, KvK number, confirm phone/email.
- Form endpoint (Formspree/Netlify), analytics choice, hosting account.
- Self-host Montserrat + IBM Plex Sans (replace Google Fonts CDN link).

## Local preview

Open any `.html` directly, or serve the folder:

```
cd "Website Code" && python3 -m http.server 8080   # → http://localhost:8080
```

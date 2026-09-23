# Coney Solutions — website v2

A complete static rebuild of coneysolutions.nl. Plain HTML, one stylesheet, one
script, no framework and no server. It deploys to Cloudflare Pages or Netlify by
dropping this folder in.

Content follows `CS Website improvements.docx`. Where that document is silent,
the current live site's own wording is used verbatim. Nothing was invented as
fact; every editorial judgement is listed under **Open items** below.

---

## 1. What is in here

```
Website v2/
├── index.html …………………… 17 built pages (do not hand-edit, see §2)
├── css/coney.css ……………… the whole design system
├── js/coney.js …………………… all behaviour
├── js/lenis.min.js ………… vendored smooth scroll (MIT), self-hosted
├── assets/ ……………………………… logos, images, icons, favicons
├── _src/ ………………………………… page sources — THIS is what you edit
├── _partials/ ………………………… shared header + footer + the build script
├── _redirects, robots.txt, sitemap.xml, favicon.ico
```

Pages: home, services, software, academy, over-ons, hoe-wij-werken, vacatures,
two vacancy pages, contact, 404, and six use-case pages (audit management,
control monitoring, control & risk monitoring, migration analytics,
procesverbetering, transfer pricing analytics).

---

## 2. How to change something

The header and footer appear on every page. To avoid seventeen copies drifting
apart, each page's body lives once in `_src/` and the shared parts live once in
`_partials/`. One command stamps them together:

```bash
python3 _partials/build.py
```

- **Change page copy** → edit the matching file in `_src/`, run the build.
- **Change the nav or footer** → edit `_partials/header.html` or `footer.html`,
  run the build. Every page updates.
- **Change a colour, size or spacing** → edit the token block at the top of
  `css/coney.css`. Never hard-code a colour in a page.

The build needs nothing but Python 3, which macOS already has. The output is
ordinary static HTML; nothing at runtime depends on the build step.

---

## 3. The design

Four devices carry the whole site. Everything else is restraint around them.

**The dither wipe.** Every section headline is revealed by two bars of 7px
squares sweeping across it with frayed edges, first in the red-orange brand
gradient and then in the text colour. The words appear to resolve out of pixels.
Add it to any heading with `class="fx-wipe"`. It degrades to plain text without
JavaScript and is disabled under `prefers-reduced-motion`.

**The chapter flip.** Sections are transparent. One fixed plate behind the whole
document cross-fades between navy and light as you scroll, so the page reads as
chapters instead of stacked blocks. Declare it per section:

```html
<section data-theme="dark">   <!-- near-black #0d1226 -->
<section data-theme="navy">   <!-- brand navy  #212c56 -->
<section data-theme="mist">   <!-- pale        #f4f6fb -->
<section data-theme="light">  <!-- white -->
```

The header reads the section directly behind it, separately from the chapter
line, and swaps the logo and bar colours accordingly. That is what `data-header`
on the body is for; do not remove it or the white logo will land on white.

**The process scene.** The homepage pins a diagram that builds itself across four
scroll steps: scattered events, an event log, the discovered process, the places
it deviates, and a monitor that keeps watching. The vector layer is SVG so the
labels are real, selectable, translatable text; the moving tokens are a canvas
overlay that follows the SVG paths with `getPointAtLength`. Under reduced motion
it renders the finished diagram and stops.

**Statement moments.** Full-bleed type at up to 8rem with one word in the brand
gradient, each line rising out of its own mask. Used exactly three times across
the site, always in the company's own words: "Van ad-hoc naar continuous" on the
homepage, "Discover Your Data" on Over ons, "Learn & apply" on the Academy.
Using it more often would spend the effect.

Supporting components: `.window` (the live monitor card), `.float-card` (chips
that drift against the pointer), `.mesh` (three slow gradient blobs that give the
navy depth), `.rail` (a horizontal card gallery with snap and arrow controls),
`.wordband` (outlined type scrolling as texture), `.codeblock`, `.marquee`,
`.card`, `.tool`, `.svc`, `.acc`, `.steps`, `.quote`, `.stats`, `.cta`, `.org`.

Micro-interactions: cards catch a soft highlight under the cursor, primary
buttons lean toward it, a hairline progress bar tracks the page, and browsers
that support cross-document view transitions cross-fade between pages. All of it
is skipped under `prefers-reduced-motion` or on touch.

**Performance notes.** The mesh uses multi-stop radial gradients rather than a
blur filter, because a 60px blur on a half-viewport element has to be rasterised
every frame. The ambient dot grid batches its fills into six alpha buckets and
runs at 32fps only while the hero is on screen. Both canvases stop when their
section leaves the viewport.

## 4. QA switch

Append `?qa` to any URL to render the finished state at once: no smooth scroll,
no scroll-triggered reveals, no wipe animation, no running animation loops, and
every chapter painted with its own background so a single screenshot shows the
real colour rhythm.

- `?qa&solo=aanpak` renders one section on its own, by id.
- `?qa&p=0.65` pins the process scene at a chosen point in its four steps.
- `?qa&theme=navy` pins one chapter colour.
- `?qa&y=1800` jumps to a scroll offset.

In QA mode `window.coneyRefresh()` forces a synchronous update after a
programmatic scroll, so a test can check the scene without waiting on
`requestAnimationFrame`.

Screenshot tooling captures the top of the layout, so `solo` plus `p` is how a
mid-page, mid-animation state gets photographed. Note that headless Chrome's
`--virtual-time-budget` never drains on a page with continuous animation; use a
plain delay instead.

`_preview/` holds reference screenshots of the finished sections. It is a
working folder, not part of the site.

`_partials/overflow-check.html` loads every page in an iframe at 360, 390, 768,
1024 and 1440 pixels and reports any horizontal overflow.

---

## 5. Before this goes live

1. **Form endpoint.** `contact.html` posts to a placeholder. Create a Formspree
   (or Netlify Forms) endpoint and replace `REPLACE-WITH-REAL-FORM-ID` in
   `_src/contact.html`. Until then the form does not deliver; the page offers
   the mail address as a fallback.
2. **Self-host the fonts.** Montserrat, IBM Plex Sans and IBM Plex Mono load
   from Google's CDN. Download and serve them locally before launch, both for
   speed and because the CDN call sends visitor IPs to a third party.
3. **Analytics.** Nothing is installed. Plausible is the light, cookie-free
   option; GA4 needs a consent banner.
4. **Redirects.** `_redirects` maps the old WordPress paths. Check it against
   the real URL list in Search Console before switching DNS.
5. **Exclude the working folders.** `_src/` and `_partials/` do not need to be
   published. On Cloudflare Pages add them to `.assetsignore`; on Netlify they
   are harmless but you may prefer to strip them in the deploy step.

---

## 6. Open items — decisions to confirm

These are places where the source material was incomplete, stale or internally
inconsistent. Each was handled the way a careful editor would, and each is
listed so it can be overruled.

**Content the document asked about**

- *Classroom locations.* The document asks whether "Rotterdam, Halfweg
  (Amsterdam), Eindhoven en Zellik (Brussel)" is still correct. Since the office
  has moved to Haarlem, that line is **left off the Academy page** pending
  confirmation. Send the current list and it goes back in.
- *Client logos.* The document says "update de opdrachtgevers". Only Shurgard,
  Centric and Rabobank exist as assets, so those are what the marquee shows.
- *Clickable references.* Making the client logos link to case stories was
  marked optional. There are no case stories yet, so they are not links.
- *Highlight images.* The three highlight tiles reuse the existing Services,
  Process Mining and Academy marks, all at an identical size in identical
  frames, which is what the document asked for. Swap in new artwork any time.
- *Vacancy photos.* The document asks to fix a photo whose text sat behind the
  headings. The rebuilt vacancy pages put no text over photography at all, so
  the problem cannot recur.

**Spelling and naming corrected**

- *Evidant, not Evident.* The document spells the product both ways. Conify's
  own site says **Evidant**, so that spelling is used everywhere.
- *ACL Analytics, not "ACL Anlaytics".* Typo in the source, corrected.
- *zusterbedrijf,* written as one word.

**Editorial judgement calls**

- *Services page headline.* The live page's H1 is "Advanced Analytics" even
  though the page is called Services and covers three things. That wording is
  kept as-is, but it is worth changing: it hides two thirds of the page from
  search and from a first-time reader.
- *Vacancies.* The document supplies updated copy for Consultant data-analyse
  and GRC Consultant, while the live site says no vacancies are open. Both
  vacancy pages are built and linked. Confirm they should be public.
- *"Wie zijn wij?"* appears under the Consultant vacancy in the document. It is
  reused on the GRC vacancy page too, which would otherwise have no company
  section.
- *Use-case pages* are built from the live site's own copy. Their old line about
  Conify being "een nieuw merk" is replaced by the sister-company framing the
  document uses elsewhere, so the site does not contradict itself.
- *Footer news list dropped.* The live footer links four 2022 posts about Minit
  and Precisely, which the new tool list supersedes. They are not carried over.
- *Route description removed.* The document asks to remove or replace "Download
  de routebeschrijving" on the contact page. The matching footer link was
  removed with it.
- *Consultancy intro line.* The document's replacement text starts directly with
  "Advanced Analytics ondersteuning richt zich op…", so the old opening sentence
  ("Wij bieden consultancy aan op diverse gebieden…") is gone, as written.

- *Illustrative figures.* The monitor card, the hero chips and the process
  diagram show example values: 100% of the population, 24/7, 37 deviations, 12%
  rework, and a six-step purchase-to-pay flow. They are labelled on the page as a
  schematic example. Swap them for real anonymised numbers from a project when
  you have one cleared, and they stop being decoration and start being proof.

**Still to supply**

Real numbers beyond "20+ jaar" and "circa 10 personen", trainer names and
photos, case stories, and any new photography.

---

## 7. Removing the smooth scroll

`js/lenis.min.js` gives the page its weighted scrolling. It is self-hosted, runs
only on pointer devices wider than 900px, and is skipped entirely under
`prefers-reduced-motion`. To remove it, delete the one `<script>` tag from
`_partials/build.py` and rebuild. Everything else keeps working.

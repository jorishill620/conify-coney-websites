# The "Conify Site" plugin

Read this when you touch the plugin itself — its PHP, the setup screen, form
slots, text pages, redirects or a release. For ordinary page and style changes
`SKILL.md` is enough.

## What it is

`python3 _partials/wordpress.py` turns the built static site into a WordPress
plugin at `C Full Website/WordPress/conify-site/`, zipped to
`conify-site.zip`. The static site stays the single source of truth: change
`_src/` or `_partials/`, run the script, hand over the zip.

The design applies **per page**, through `theme_page_templates` +
`template_include` and each page's `_wp_page_template` meta. A page that is not
connected keeps whatever it had before (usually the old Beaver Builder layout).

## Hand-written vs generated

| | |
|---|---|
| Hand-written | `_partials/wordpress/conify-site.php` (front end), `_partials/wordpress/includes/admin.php` (setup screen) |
| Generated | `templates/<lang>/*.php`, one per page, plus `includes/data.php` (templates, slugs, SEO texts, redirects, form slots) |
| Tables that drive the generation | `PAGES`, `GENERIC`, `FORMS`, `LANGUAGES`, `REDIRECTS` at the top of `_partials/wordpress.py` |
| WordPress-only CSS | `css/wordpress.css` (admin bar, Gravity Forms in the Conify look) |

Adding a page means adding it to `PAGES` **and** creating `_src/<slug>.html`.
Removing one means taking it out of `PAGES` and usually adding its old slug to
`REDIRECTS`.

## The setup screen

Admin menu → **Conify Site**. Five sections:

1. **Pages** — connects every page in one click. Existing pages keep their URL,
   Yoast settings and old content (hidden, restored by Undo); missing pages are
   created. Also lists text pages.
2. **Forms** — pick the Gravity Form for each slot. Each slot shows a `label`
   and a `hint` from the `FORMS` table in `wordpress.py`.
3. **Redirects** — off until Joris approves `_partials/redirects.csv`.
4. **Titles and descriptions (Yoast)** — writes the new SEO texts into each
   page's Yoast fields; old texts are kept and come back with Restore or Undo.
5. **Old pages, blog and news** — the 190 old addresses.

**Undo** puts every page back on its previous template, returns pages the
plugin created to draft, and switches redirects off. Never press
"Verbinding verbreken" yourself.

**A plugin upload does not connect a newly added page.** Joris has to press
"Verbind alle pagina's opnieuw" once. Symptom when he hasn't: the new page
shows the old design, or looks like it redirects somewhere else. Say so
explicitly in the handover whenever a release adds or removes a page.

## Form slots

`<!--wp:form contact-->…<!--/wp:form-->` in a page source marks a spot that
becomes `conify_site_form('contact')`, rendering the Gravity Form chosen on the
setup screen. Everything between the markers is the static stand-in used in the
local preview and in the standalone export.

Two slots exist, both on the contact page: `contact` and `newsletter`. Before a
form is chosen the page shows a mail-address fallback (`conify-form-fallback`),
which the smoke test asserts.

Current state: the contact slot is Gravity Form #1. The newsletter slot points
at #49, which is itself a full contact form — the design expects one e-mail
field, so that still needs an email-only form.

## Text pages

Template **"Conify – Tekstpagina"**, designed in `_src/tekstpagina.html`. Title
and body come from the WordPress page itself, so they stay editable there; for
Beaver Builder pages the plugin shows the plain copy of the text that Beaver
Builder keeps, without the old layout. Any page can be given this template.

The two legal pages (`/juridisch/`, `/privacy-policy/`) use it. Their prepared
text is in `C Full Website/Website Code/_proposals/legal/`.

## Redirects

`_partials/redirects.csv` — semicolon-separated so it opens in Excel/Numbers.
Every old page, blog post and archive with its fate: `redirect` → Target
(`page#anchor`, or `index` for the homepage), `keep (text page)`, or already
handled. Change a line, rebuild, upload. **They stay switched off until Joris
approves the file.**

## Languages

`LANGUAGES = {"nl": ""}` maps a language code to the folder of built pages
inside `Website Code`. Dutch is the site root. For English, build the English
pages into `en/` and add `"en": "en"`; WPML or Polylang decides the language,
the plugin picks `templates/en/` with Dutch as fallback, and links stay within
the language. The English rollout is on hold.

## Checks

With PHP installed (`brew install php`) every build syntax-checks all 24 PHP
files and runs `_partials/wordpress-tests/smoke.php` — 105 checks against a
small stand-in for WordPress: connecting pages and Undo, every template
rendering, script enqueues, links, form slots, SEO texts, redirects. A failure
stops the build and no zip is written.

When a check fails because the site legitimately changed, fix the assertion by
**deriving** the fact from the generated data rather than hard-coding a new
list. Both the page count and the viz-page list have already broken once by
being literals.

## Releases and rollback

Since November 2026: merging a pull request into `main` makes GitHub build, test and
publish a release per changed site (`.github/workflows/sites.yml`,
`_shared/ci/release.py`). The plugin's shared tools (`_shared/wordpress/site-tools.php`)
let WordPress see that release as an update, once `SITE_UPDATES_GITHUB_TOKEN` is set in
`wp-config.php`. Staging (`stage*.` hosts) installs it by itself; live is one click
under Plugins.

Version format `<range>.YYYYMMDD.HHMM`, stamped automatically: Conify `1.3`, Coney live
`1.0`, Coney rebrand draft `1.1`. Each plugin only takes releases in its own range, so
keep the ranges.

The same shared tools add a **Melding en updates** screen under the plugin's menu: a
notice bar above every page (text, link, end date) for urgent messages, and the update
status. Staging hosts always send `noindex`.

Rollback: download the previous release's `.zip` from GitHub Releases and upload it
(Plugins → Plugin uploaden → Huidige vervangen). The Undo button on the setup screen is
the other escape hatch.

Staging first, always. Team guide: `HOW-TO-CHANGE-THE-WEBSITE.md`.

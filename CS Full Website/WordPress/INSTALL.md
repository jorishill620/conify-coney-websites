# Coney Site plugin — staging (stage1.coneysolutions.nl)

`coney-site.zip` puts the new design on WordPress. It does not change the theme
(Astra / onlineprecision), Beaver Builder or any page content. Everything it does
can be undone with one button, and deactivating the plugin removes it entirely.

> **Who uploads:** you do. Claude builds and tests the `.zip` and says what to
> check; the upload in wp-admin is a human step. See `RELEASES.md` in the main
> folder for the routine and the log of uploaded versions.


Never edit the plugin files by hand; they are generated from the static site:

```bash
cd "CS Full Website/Website Code" && python3 _partials/wordpress.py
```

The build checks every internal link, syntax-checks the PHP and runs a smoke test
against a small stand-in for WordPress (125 checks). A failing check stops the build.

## Status on staging (22 September 2026)

- Plugin installed and active (version 1.0.20260922.0058).
- **1. Pages:** all 15 connected. Reused: homepage, /academy/, /over-ons/, /contact/.
  Created: /diensten/, /data-analyse/, /process-mining/, /data-driven-grc/, /consultancy/,
  /adviespartner/, /analyticspartner/, /aanpak/, /cases/, /werken-bij/, /scan/.
  14 text pages (privacy, algemene voorwaarden, the thank-you pages) show their own text
  in the new design.
- **2. Forms:** contact = "Contact" (#1), newsletter = "Coney Solutions Nieuwsbrief" (#55).
- **3. Redirects:** on. /services/ → Diensten, /hoe-wij-werken/ → Hoe wij werken,
  /vacatures/ → Werken bij, /maak-een-afspraak/ → Contact, /nieuwsbrief/ → Contact.
- **4. Titles and descriptions:** the new texts are in Yoast ("Restore the old ones" undoes it).
- **5. Old addresses:** **off**, waiting for approval of `Website Code/_partials/redirects.csv`
  (153 rows: old software pages → conify.nl, use cases → Cases, trainings → Academy or
  Conify, demo requests → Conify contact, blog posts → the most relevant page).

## Install or update

**Plugins → Plugin toevoegen → Plugin uploaden** → `coney-site.zip` → Nu installeren.
If it is already installed, WordPress asks to **replace the current version** → confirm.

## Setup screen (admin menu → Coney Site)

1. **Pages** — *Connect all pages*. Existing pages keep their URL, Yoast settings and old
   content (hidden, restored by Undo). Missing pages are created. LiteSpeed is purged.
2. **Forms** — choose the Gravity Form per slot. Until then a mail link shows.
3. **Redirects** — old pages that were merged into a new one.
4. **Titles and descriptions** — writes the new SEO texts into Yoast; the old ones are kept.
5. **Old addresses** — tick to redirect every old page, post and archive in `redirects.csv`.
   The old pages stay in WordPress, untouched; untick to undo.

## Check

- [ ] Every page in the table shows "new design".
- [ ] Menus, the product rail on wide screens, the interactive visuals, the scan, the case sheets.
- [ ] Contact: send a test message (Gravity Forms has spam protection, so a person has to do
      this) and check Formulieren → Inzendingen and the notification mailbox.
- [ ] Newsletter sign-up (form #55 posts to ActiveCampaign via the add-on).
- [ ] A non-existing URL shows the new 404 page.
- [ ] In a private window (logged out = what visitors get from the cache), and on a phone.

## Undo

**Coney Site → Undo**: every page goes back to its previous template, created pages go back
to draft, redirects switch off, the old Yoast texts come back.

## If something looks wrong

- **Sections stay invisible / no animations:** LiteSpeed Cache → Page Optimization: add
  `coney-site` to *JS Excludes*, *JS Deferred/Delayed Excludes* and *CSS Excludes*, then Purge All.
  (A safety net in the template shows the page without animations if the script is held back.)
- **Old theme styling shows through:** another plugin loads CSS the plugin does not filter yet;
  send a screenshot.
- **Other plugins on these pages:** Google Analytics/Tag Manager, ConvertBox and Social Warfare
  still load (they come from the Online Precision hooks and plugins). ConvertBox logs a harmless
  "Not Found" error in the console; that was already the case on the old pages.

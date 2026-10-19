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
against a small stand-in for WordPress (170 checks). A failing check stops the build.

## What this version is (19 October 2026)

The **content that is live today**, in the new design. Same 29 pages, same URLs,
same words. Everything else on the site — the 53 blog and news posts, the ~45
thank-you, download and aanvraag pages, `/events/`, the two old vacancy pages —
is left exactly as it is, on the current theme.

The September version, with newly written content and a new page structure, is
parked in `Website Code (nieuwe content)/`. Uploading this zip replaces it on
staging; the parked version can be rebuilt and uploaded whenever you want it back.

## Install or update

**Plugins → Plugin toevoegen → Plugin uploaden** → `coney-site.zip` → Nu installeren.
If it is already installed, WordPress asks to **replace the current version** → confirm.

Because this version has a different page list from the one on staging now, open
**Coney Site → 1. Pagina's** and press **Verbind alle pagina's opnieuw** after the
upload. Without it the new pages stay on the old design.

## Setup screen (admin menu → Coney Site)

1. **Pages** — *Connect all pages*. All 29 already exist in WordPress, so each one
   keeps its URL, its Yoast settings and its old content (hidden, restored by Undo).
   Nothing is created. LiteSpeed is purged.
2. **Forms** — choose the Gravity Form per slot: contact (#1), nieuwsbrief (#55),
   open sollicitatie (#47). Until then a mail link shows.
3. **Redirects** — nothing to do in this version: no page moved.
4. **Titles and descriptions** — writes the new SEO texts into Yoast; the old ones
   are kept ("Restore the old ones" undoes it). Most live pages had no description.
5. **Old addresses** — nothing to do in this version either.

## Check

- [ ] Every page in the table shows "new design", including the four pages under
      `/software/diligent-one-platform/`.
- [ ] Menus and flyouts, the Services and Software overviews, the two interactive
      visuals (Control Monitoring, Control & Risk Monitoring).
- [ ] `/maak-een-afspraak/`: the Bookings agenda loads inside the page.
- [ ] Contact: send a test message (Gravity Forms has spam protection, so a person
      has to do this) and check Formulieren → Inzendingen.
- [ ] `/open-sollicitatie/`: the form shows its upload field (that comes from
      Gravity Forms, not from the template).
- [ ] A blog post and a bedankt-page still look the way they do now.
- [ ] A non-existing URL shows the new 404 page.
- [ ] In a private window (logged out = what visitors get from the cache), and on a phone.

## Undo

**Coney Site → Undo**: every page goes back to its previous template and the old
Yoast texts come back. No page is unpublished, because none was created.

## If something looks wrong

- **Sections stay invisible / no animations:** LiteSpeed Cache → Page Optimization: add
  `coney-site` to *JS Excludes*, *JS Deferred/Delayed Excludes* and *CSS Excludes*, then Purge All.
  (A safety net in the template shows the page without animations if the script is held back.)
- **Old theme styling shows through:** another plugin loads CSS the plugin does not filter yet;
  send a screenshot.
- **Other plugins on these pages:** Google Analytics/Tag Manager, ConvertBox and Social Warfare
  still load (they come from the Online Precision hooks and plugins). ConvertBox logs a harmless
  "Not Found" error in the console; that was already the case on the old pages.

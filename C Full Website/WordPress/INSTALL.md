# Conify Site plugin — staging

`conify-site.zip` puts the new design on WordPress. It does not change the theme
(Astra / onlineprecision), Beaver Builder or any page content. Everything it does
can be undone with one button, and deactivating the plugin removes it entirely.

> **Who uploads:** you do. Claude builds and tests the `.zip` and says what to
> check; the upload in wp-admin is a human step. See `RELEASES.md` in the main
> folder for the routine and the log of uploaded versions.

Never edit the plugin files by hand; they are generated from the static site:

```bash
cd "C Full Website/Website Code" && python3 _partials/wordpress.py
```

## 1. Install or update

**Plugins → Add New Plugin → Upload Plugin** → `conify-site.zip` → Install.
If it is already installed, WordPress asks **Replace current with uploaded** → confirm.
Activate if needed.

## 2. Connect the pages (admin menu → Conify Site)

The table lists the 17 pages of the new design and the WordPress page each one uses:

- Existing pages are **reused**: same URL, same Yoast settings. Their old Beaver
  Builder content stays stored underneath and comes back with Undo.
- The homepage uses the current front page (Settings → Reading).
- **3rdRisk** (/3rdrisk/) and **Training** (/training/) do not exist yet and are created.

Click **Connect all pages**. The LiteSpeed cache is purged automatically.

## 3. Forms and redirects (same screen)

- **Forms:** choose the Gravity Form for the contact form and for the newsletter
  sign-up. Until then those spots show a mail link.
- **Redirects:** tick the box to send old pages to their new place
  (/conify-academy/ → Training, /ons-team/, /vacatures/ and /hoe-wij-werken/ → Over ons,
  /maak-een-afspraak/ and /nieuwsbrief/ → Contact).
- **Save forms and redirects.**

## 4. Titles and descriptions (same screen)

Existing pages keep their own (older) Yoast title and description until you click
**Use the new titles and descriptions**. That writes the texts of the new design into
each page's Yoast fields (and the Yoast 404 title), so they stay editable in Yoast.
**Restore the old ones** (or Undo) puts the previous texts back.

## 5. Old pages, blog and news (same screen)

The pages of the new design and the text pages (privacy, legal, thank-you pages) are
connected with **Connect all pages**. Everything else from the old site (old products,
trainings, sign-up and download pages, the blog and its archives) is in the list
`Website Code/_partials/redirects.csv`. Tick **Redirect the old addresses** and Save to
send each of them to its new page. The old pages stay in WordPress untouched; untick to undo.

## 6. Check

- [ ] Every page in the table shows "new design"; open each via its link.
- [ ] Menus, product-page side rail, interactive visuals, use-case pop-ups.
- [ ] Contact: send a test message (the form has a reCAPTCHA, so a person has to do this);
      check it under Formulieren → Entries and in the mailbox that gets the notifications.
- [ ] A non-existing URL shows the new 404 page.
- [ ] In a **private window** (logged out = what visitors get from the cache).
- [ ] On a phone.

## Undo

**Conify Site → Undo**: every page goes back to its previous template, the created
pages go back to draft, redirects switch off. **Connect all pages** again at any time.

## If something looks wrong

- **Sections stay invisible / no animations:** LiteSpeed Cache → Page Optimization.
  Add `conify-site` to *JS Excludes*, *JS Deferred/Delayed Excludes*, *CSS Excludes*
  (and the UCSS allowlist if "Generate UCSS" is on). Purge All.
- **Old theme styling shows through:** send a screenshot; another plugin loads CSS
  the plugin does not filter out yet.
- **The form looks off:** send a screenshot of the contact page; Gravity Forms
  styling is tuned on staging.

## Before going live

- The homepage **proof strip** placeholders (`[jaar]`, `[X]+`, "Partnerbadge") must be
  filled in or removed before going live.

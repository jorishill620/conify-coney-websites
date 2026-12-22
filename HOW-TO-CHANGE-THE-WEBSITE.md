# How to change the website

For everyone at Conify and Coney Solutions. No coding needed: you describe the
change, Claude makes it, a colleague approves it, WordPress installs it.

Covers **conify.nl** and **coneysolutions.nl** (live and the rebrand draft).
processmining.nu is not in this setup yet.

## What you need once

- A **GitHub account** with access to this repository (ask Joris or Michael).
- A **Claude account** with Claude Code, connected to GitHub.
- For the last step only: a **wp-admin login** on the site.

## Making a change

1. Go to **claude.ai/code**, choose the repository `conify-coney-websites`, and say
   what you want, in Dutch or English. Be specific: which site, which page, what
   should it say. Example: *"Op conify.nl, contactpagina: vervang het telefoonnummer
   door 020 123 4567."*
2. Claude makes the change, runs the build and the checks, and opens a **pull
   request**: a page on GitHub that shows exactly what changed and why.
   Not right? Tell Claude in the same chat; it updates the pull request.
3. Ask a **reviewer** (Michael or Joris) to approve the pull request. Nothing reaches
   a website without that second look.
4. The reviewer clicks **Merge**. GitHub builds the plugin again, tests it in a real
   WordPress, and publishes a **release** (about 3 minutes):
   <https://github.com/jorishill620/conify-coney-websites/releases>
5. **Staging** (stage2.conify.nl, stage1.coneysolutions.nl) installs it by itself
   within about 12 hours. To see it now: wp-admin → Plugins → *Controleer op updates*
   → **Nu bijwerken**. Check the page.
6. **Live**: same click in the live wp-admin, after staging looks right.
7. Only if the release notes say *pages were added or removed*: admin menu →
   **Conify Site** / **Coney Site** → **Verbind alle pagina's opnieuw**.

## Something is wrong on the live site

- **Put back the previous version:** open the releases page, download the
  `.zip` of the release before, then wp-admin → Plugins → Plugin toevoegen → Plugin
  uploaden → *Huidige vervangen door de geüploade*.
- **Urgent message, no time for a change:** wp-admin → Conify Site / Coney Site →
  **Melding en updates**. Type a line, tick *Melding aan*, save. It shows at the top
  of every page straight away, until the date you set or until you switch it off.
- **Everything is broken:** Conify Site / Coney Site → **Undo** puts every page back
  on the old design. Ask Joris or Michael before using it on live.

## Rules Claude follows (and so do we)

- Claude never logs in to WordPress. People install updates.
- No claims, figures, customer names or quotes that are not already approved.
  Claude will refuse to invent them and will ask instead.
- Software, licences and tool training belong on Conify; advice, realisation and
  training belong on Coney Solutions.
- Staging first, always.

## For Joris and Michael: one-time setup

These need someone with admin rights; nothing here can do them for you.

1. **GitHub → Settings → Branches**: protect `main`. Require a pull request, one
   approval, and the check *Build and test* to pass.
2. **GitHub → Settings → Collaborators**: add colleagues with *Write* access.
   Better: move the repository into a company-owned GitHub organisation.
3. **A read-only token for WordPress**: GitHub → Settings → Developer settings →
   Fine-grained tokens → only this repository, permission *Contents: Read-only*,
   expiry 1 year (put the renewal date in a calendar). On every site, add to
   `wp-config.php` (the hosting provider can do this):

   ```php
   define( 'SITE_UPDATES_GITHUB_TOKEN', 'github_pat_…' );
   ```

   If the repository moves to a company organisation, also add
   `define( 'SITE_UPDATES_REPO', 'organisation/conify-coney-websites' );`.
4. **First install**: upload the first release's `.zip` once by hand on each site.
   From then on, updates arrive through Plugins.
5. **Dry run**: each colleague makes one small real change, start to finish.

## How it works, for the curious

- Each site is a static site in this repository (`C Full Website/`, `CS Full
  Website/`), turned into a WordPress plugin by `_partials/wordpress.py`.
- `.github/workflows/sites.yml` builds all three plugins on every pull request, runs
  their checks, and installs them in a throwaway WordPress to test the updater, the
  notice bar and the staging rules (`_shared/tests/`).
- After a merge, `_shared/ci/release.py` publishes a release for each site whose
  source changed. Each site has its own version range (Conify `1.3.*`, Coney live
  `1.0.*`, Coney rebrand `1.1.*`), so the plugins never pick up each other's updates.
- The shared plugin code (updates, notice bar, noindex on staging) is in
  `_shared/wordpress/site-tools.php`.

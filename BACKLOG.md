# Backlog — what is finished but not live yet

**V1** is the version that goes live on conify.nl. Work that is finished but
held back for a later version stays in the source, switched off, so nothing is
lost and nothing has to be kept in sync in a second folder.

The switch is one line in `C Full Website/Website Code/_partials/build.py`:

```python
VERSION = (1, 0)     # raise to (1, 1) and everything below joins the site
```

Blocks in `_src/` carry a marker:

```html
<!--since:1.1 hero-film-->  ... only built from version 1.1 ... <!--/since:1.1-->
<!--until:1.1 hero-plain--> ... only built before version 1.1 ... <!--/until:1.1-->
```

Build, check, hand over the `.zip` — the same routine as always (`RELEASES.md`).

## Parked for V1.1

| What | Where it lives | Why it is held back |
|---|---|---|
| Hero film on the homepage (the desk scene with 3rdRisk on the screen) | `_src/index.html` → `since:1.1 hero-film`, scene in `_partials/viz/desk-3rdrisk.html` | A nicer version is going to be made. V1 ships a plain hero with the same words (`_partials/hero-copy.html`), so only the visual changes when it comes back. |
| "Vind een match voor mij" on the homepage | `_src/index.html` → `since:1.1 keuzehulp` | Hidden for now. **The page itself stays live** at `/vind-een-match/` and keeps working; it is simply not linked from the homepage any more. |

The same desk animation still runs on **Over ons** ("Zo ziet ons werk eruit"),
so the work is visible on the site and keeps being tested.

## Open decisions, not parked work

These are claims on the live site that need an answer from the CEO rather than
a switch:

- **Training offer** — the training page lists KNIME, Process Science, Evidant
  and 3rdRisk courses that do not appear on the current Conify Academy page.
  Confirm they can be booked, or change them to "op aanvraag".
- **"We reageren binnen één werkdag"** on the contact page — keep only if the
  team can guarantee it.
- **KNIME reseller status** — the site says you can buy KNIME through Conify.
  The Analytics Platform is free; only Business Hub is sold, and Conify is not
  in KNIME's public partner directory.

Settled since: implementation is now presented as an optional service, not as
something included in every licence.

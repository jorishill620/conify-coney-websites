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
| The AVG / GDPR use case | `_src/use-cases.html` → `since:1.1 uc-avg-card` and `uc-avg-modal` | Taken out of V1 on 12 October 2026. The card and its pop-up come back together, and the intro counts them: `uc-count` says "Zestien" before 1.1 and "Zeventien" from 1.1. **Also put `AVG/GDPR,` back in the page description** — the meta block is read before the version markers are applied, so it could not carry one. `_partials/redirects.csv` sends an old blog post to `use-cases#avg-gdpr`; until 1.1 that lands on the page without opening anything, which is a soft landing, not an error. |
| Diligent Policy Manager, a whole new product page | `_src/policy-manager.html` → `since: 1.1` in its meta block | Written 12 October 2026, awaiting Joris's approval. A page can now be held back whole, not just a block: `build.py` skips it and deletes any build it left behind, so it reaches neither the static site nor the plugin. Review copy: `_standalone/policy-manager.html`, one file that opens in a browser (not in git; regenerate with `VERSION = (1, 1)` and `python3 _partials/standalone.py policy-manager > _standalone/policy-manager.html`). |
| ACL AI Studio, a whole new product page | `_src/acl-ai-studio.html` → `since: 1.1` in its meta block | Written 30 October 2026 from Diligent's launch press release and the ACL AI Studio help pages; awaiting Joris's approval. Review copy: `_standalone/acl-ai-studio.html` (not in git). To release: drop `since: 1.1` from the meta block, add `acl-ai-studio` to `PAGES` in `_partials/wordpress.py`, link it from `header.html` (flyout + mobile menu), `footer.html`, `_src/diligent.html`, and replace the plain mention on `_src/acl-analytics.html` (AI command section) with a link; add a lineup card if wanted; then rebuild the plugin and use "Verbind alle pagina's opnieuw". Not stated by Diligent, so left out: encryption, retention, whether data trains models, pricing. The "60% faster" figure in press coverage is from a Diligent-commissioned study and was not used. |

The same desk animation still runs on **Over ons** ("Zo ziet ons werk eruit"),
so the work is visible on the site and keeps being tested.

### Still to do when Policy Manager goes to 1.1

The page exists and stands on its own; nothing links to it yet, by design.
Wiring it in means:

- `_partials/wordpress.py` → add `policy-manager` to `PAGES`, so the plugin
  builds a template for it.
- `_partials/lineup/policy.html` → a lineup card, then add it to the lineup rows
  on `technologie.html` and on each product page. Those rows show four products
  at a time, so decide per page which one it replaces.
- `_partials/header.html` → the Technologie flyout and the mobile menu, under
  "Diligent-oplossingen" beside ACL Analytics and 3rdRisk.
- `_partials/footer.html` → the same two columns.
- `_src/diligent.html` → "Policy Manager" is already named in the Compliance
  pillar; make it a link.
- `_src/technologie.html` → the chapter nav at the top.
- A homepage tile, if it belongs there at all.
- `_src/training.html` → a training card, if there is one. The page currently
  points its training link at the Diligent One Platform training.
- Raise `VERSION` to `(1, 1)` in `_partials/build.py`.

## Open decisions, not parked work

These are claims on the live site that need an answer from the CEO rather than
a switch:

- **"We reageren binnen één werkdag"** on the contact page — keep only if the
  team can guarantee it.
- **KNIME reseller status** — the site says you can buy KNIME through Conify.
  The Analytics Platform is free; only Business Hub is sold, and Conify is not
  in KNIME's public partner directory.
- **A Dutch customer quote on the ACL Analytics page** — the English Diligent
  quote was removed on review. A real quote needs text, name, role and
  organisation, and the customer's permission before it goes up. Until then the
  slot holds a statement instead of an attributed quote.
- **Policy Manager's accent colour** is green (`--p-policy:#3f9142`), picked
  because it sits in the one wide gap left in the set: 78° from KNIME amber and
  55° from Evidant teal, 3.9:1 on white. One token to change if another colour
  is wanted.
- **Diligent publishes no figures for Policy Manager** — no customer counts, no
  time to value, no ROI. The page therefore carries no statistics block where
  the other product pages carry three. If Diligent supplies figures, there is
  room for them.
- **"12 dagen van eerste gesprek tot livegang"** on the 3rdRisk page — the
  October review corrected the number from 10 to 12, which is now live. It is
  the same delivery promise that was taken off the hero and the homepage on
  2 October because it could not be guaranteed. Keep or drop, in one edit.

Settled since:

- **Implementation** is presented as an optional service, not as something
  included in every licence.
- **Training**, October 2026: a standard training for every product, plus
  training tailored to a client. The page says only that — no levels, durations
  or prices. Those can be added per product once the content exists.

## Loose ends

Small, concrete, nobody's decision — they just have not been done. Keep this
list current; the `conify-website` skill points here rather than carrying its
own copy.

- **The Microsoft Bookings agenda offers the wrong services.** It still lists
  "Gratis KYP.ai productivity mining advies" and "Gratis Data360 Analyze
  consult". It needs rebuilding around KNIME, Diligent One Platform, ACL
  Analytics, Process Science, Evidant and 3rdRisk. The booking mailbox also
  sits on the coneysolutions.nl tenant
  (`conifybookings@coneysolutions.nl`), which shows in the URL.
- **The newsletter slot points at Gravity Form #49**, which is itself a full
  contact form. The design shows one e-mail field, so it needs an email-only
  form. Pick it under Conify Site → 2.
- **The contact form has not been confirmed to deliver.** Check Gravity Forms
  → Entries for form 1, the M365 quarantine and Junk, and WP Mail SMTP's Test
  Email tool and log.
- **Fonts load from the Google CDN**, which sends visitor IPs to Google.
  Self-hosting them is the one technical item in the privacy write-up that is
  ours to do.
- **The legal pages** are written and paste-ready in
  `C Full Website/Website Code/_proposals/legal/`, blocked on the two
  `[BTW-nummer …]` placeholders and the cookie decision (consent banner, or
  drop the trackers).
- **`RELEASES.md` has no rows since 22 September 2026**, and releases since
  then are untagged.
- **The 190 old-address redirects** stay off until `_partials/redirects.csv`
  is approved.
- **The imperative CTA style** Joris wrote for the homepage tiles has not been
  rolled out to the 8 homepage use-case pop-ups or the rest of the site. Open
  question, not a decision anyone has refused.

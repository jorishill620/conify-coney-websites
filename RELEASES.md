# Releases — what was uploaded, and when

Claude no longer uploads anything to WordPress. Claude builds and tests, then
hands over a `.zip`; **you do the upload**. Every upload is recorded here and
saved in the version history, so any version can be put back.

## Uploading a new version

1. **Plugins → Plugin toevoegen → Plugin uploaden** in wp-admin.
2. Choose the `.zip`:
   - Conify: `C Full Website/WordPress/conify-site.zip`
   - Coney: `CS Full Website/WordPress/coney-site.zip`
3. **Nu installeren** → **Huidige vervangen door de geüploade**.
4. Open the page that changed and check it. Claude says per release what to look at.

Only when a release says *new page*: admin menu → **Conify Site** (or **Coney
Site**) → **Verbind alle pagina's opnieuw**.

Staging first, always. Live is the same steps, done by you when staging is approved.

## Going back to an earlier version

Ask Claude for the version you want ("put back the version from before the team
removal"). Claude takes that `.zip` from the version history and hands it to you;
you upload it the same way. The Undo button on the setup screen stays available
as well: it puts every page back on the old Beaver Builder design.

## Where the versions are kept

In the git history in this folder, and since 23 Sep 2026 also in the private
GitHub repository `jorishill620/conify-coney-websites`. Every upload gets a save
point plus a tag (`conify-<version>` / `coney-<version>`), so any earlier `.zip`
can be handed back to you.

## Log

Newest first. The version number is also the plugin version shown in WordPress.

| Version | Date | Site | What changed | Uploaded to |
|---|---|---|---|---|
| 1.0.20261106.1351 | 6 Nov 2026 | Coney | Rebrand draft: hero logo stream uses white, background-free logos in equal-sized boxes | not yet uploaded |
| 1.0.20261109.1113 | 9 Nov 2026 | Coney | Rebrand draft: Conify band only on Diensten and Over ons; removed from Advies, Training and three use-case pages | not yet uploaded |
| 1.0.20261109.1144 | 9 Nov 2026 | Coney | Rebrand draft: new Use cases page (18 use cases, filter), homepage and service-page use-case sections; six old use-case pages replaced by one. Needs "Verbind alle pagina's opnieuw" | not yet uploaded |
| 1.0.20261109.1441 | 9 Nov 2026 | Coney | Rebrand draft: less white space under the Shurgard story and processmining.nu band on the homepage (no new pages) | not yet uploaded |
| 1.0.20261211.1422 | 11 Dec 2026 | Coney | Rebrand draft: homepage tiles Advies / Realisatie / Training get a glow behind the screen, the screen running off the bottom edge, two floating labels each and a pill eyebrow (option A; no new pages) | not yet uploaded |
| 1.0.20261211.1424 | 11 Dec 2026 | Coney | Rebrand draft: homepage client logos back to the live site's still row on a white strip under the hero (sliding banner removed; no new pages) | not yet uploaded |
| 1.0.20261211.1427 | 11 Dec 2026 | Coney | Rebrand draft: new processmining.nu tile above Advies (same style as the service tiles, black and purple); the processmining.nu band under the use cases removed (no new pages) | not yet uploaded |
| 1.0.20261211.1512 | 11 Dec 2026 | Coney | Rebrand draft: Shurgard client story redesigned (logo, story, three steps, quote card) on the homepage and Use cases page (no new pages) | not yet uploaded |
| 1.0.20261211.1532 | 11 Dec 2026 | Coney | Rebrand draft: full Shurgard testimonial removed from the homepage (repeated the client-story quote; no new pages) | not yet uploaded |
| 1.0.20261211.1633 | 11 Dec 2026 | Coney | Rebrand draft: use-cases hero illustration, the disc outlines now move with their discs instead of drifting apart (no new pages) | not yet uploaded |
| 1.0.20261106.1329 | 6 Nov 2026 | Coney | Rebrand draft, homepage: client logos as a moving stream inside the hero, stat band directly under the hero, new "Onze belofte" title, use cases ("Welke problemen lossen wij op?") moved under the Training tile, Conify band removed from the homepage | not yet uploaded |
| 1.0.20261104.1634 | 4 Nov 2026 | Coney | **Rebrand draft** (built on the live-content site): Diensten = Advies, Realisatie, Training, processmining.nu; software and Implementatie pages removed, old addresses redirect to conify.nl; illustrated heroes, per-page accents, coloured cards, stat band. Needs "Verbind alle pagina's opnieuw". Placeholders (.todo) still on the homepage | not yet uploaded |
| 1.0.20261030.1607 | 30 Oct 2026 | Coney | Control & Risk Monitoring visual: date counts in whole days | not yet uploaded |
| 1.0.20261030.1546 | 30 Oct 2026 | Coney | Homepage subtitle reworded; one accent on the three homepage panels; Conify named as sister company (no more "new brand"); no strip above the hero | not yet uploaded |
| 1.0.20261029.1849 | 29 Oct 2026 | Coney | Homepage tagline set like Conify's: lower case, middots — "transformeren · analyseren · overdragen" | not yet uploaded |
| 1.0.20261023.1515 | 23 Oct 2026 | Coney | **Fixes images 404'ing on WordPress**: assets/img was never packaged. The live site's stock photos are dropped altogether and replaced by the site's own renders; Services, Academy, Hoe wij werken and Contact lose their hero visual; Contact leads with the agenda | not yet uploaded |
| 1.0.20261023.1450 | 23 Oct 2026 | Coney | Homepage: the "Waar wij mee kunnen helpen" heading dropped; the three panels stand on their own | not yet uploaded |
| 1.0.20261023.1412 | 23 Oct 2026 | Coney | Homepage hero in the Conify shape: tagline "Transformeren, Analyseren, Overdragen", headline, one paragraph, one button; the figures strip and the product windows under it are gone | not yet uploaded |
| 1.0.20261019.1326 | 19 Oct 2026 | Coney | The content that is live on www.coneysolutions.nl today, in the new design: the same 29 pages at the same addresses, including the Software section. The newly written version is parked in "Website Code (nieuwe content)". Menu is the live one: Diensten, Over ons, Contact. Needs "Verbind alle pagina's opnieuw" after uploading | not yet uploaded |
| 1.0.20261016.1657 | 16 Oct 2026 | Coney | The style changes made on conify.nl since September, in Coney colours: shorter full-bleed tiles with room under the render, centred featured tile with a kicker, lineup cards, narrower highlight cards, a segmented control that scrolls from its first tab, checklists that survive a link, marquee on the Cases hero | not yet uploaded |
| 1.3.20260922.1745 | 22 Sep 2026 | Conify | "Ons team" removed from Over ons and from the navigation; /ons-team/ now goes to the top of Over ons | staging |
| 1.0.20260922.0914 | 22 Sep 2026 | Coney | First version of the new Coney site | staging |
| 1.3.20261221.1026 | 21 Dec 2026 | Conify | Knime page updated to the new brand and product line: Gravity replaces Business Hub, new figures, three customer results, deployment options; Knime tile, lineup and featured text to match | not yet uploaded |
| 1.3.20261221.1120 | 21 Dec 2026 | Conify | Knime page trimmed: carousel, role tabs, start steps and deployment cards replaced by shorter blocks; reseller statement; K-AI permission line | not yet uploaded |
| 1.3.20261221.1128 | 21 Dec 2026 | Conify | Knime page: old desktop K-AI demo replaced by a new Knime AI Assistant demo in Dutch | not yet uploaded |
| 1.3.20261221.1142 | 21 Dec 2026 | Conify | Knime platform drawing (hero, tiles, cards) redrawn as Knime Gravity; old desktop screens in the product tabs replaced | not yet uploaded |
| 1.3.20261221.1145 | 21 Dec 2026 | Conify | Knime page retold around business-critical data: new hero, unify section, ASML result, sector grid, tech-stack section | not yet uploaded |
| 1.3.20261221.1150 | 21 Dec 2026 | Conify | Knime page: audience section rewritten to four audiences | not yet uploaded |
| 1.3.20261221.1154 | 21 Dec 2026 | Conify | Knime page: two-sentence heading now one sentence per line | not yet uploaded |
| 1.3.20261221.1214 | 21 Dec 2026 | Conify | Headings of several sentences now show one sentence per line (product pages) | not yet uploaded |
| 1.3.20261221.1215 | 21 Dec 2026 | Conify | Knime page: sector blocks all the same size | not yet uploaded |
| 1.3.20261221.1230 | 21 Dec 2026 | Conify | Knime page review: search text, sovereignty, deployment terms, focused sectors and use cases, Conify higher up, training card; page menu no longer overlaps | not yet uploaded |
| 1.3.20261221.1233 | 21 Dec 2026 | Conify | Knime page: "Voer het uit." in yellow | not yet uploaded |
| 1.3.20261221.1236 | 21 Dec 2026 | Conify | Knime page: Analytics Platform tab shows the desktop window from the live page again | not yet uploaded |
| 1.3.20261221.1238 | 21 Dec 2026 | Conify | Knime page: desktop window fills its space in the Analytics Platform tab | not yet uploaded |
| 1.3.20261221.1602 | 21 Dec 2026 | Conify | Event page: colleague's edits (room 1.9, welcome team, sign-up deadline, new Diligent logo); page address /event → /270317 (existing page needs its permalink changed by hand) | not yet uploaded |
| 1.3.20261221.1634 | 21 Dec 2026 | Conify | Plugin lets the all-digit event address 270317 be saved (WordPress added -2) | not yet uploaded |
| 1.3.20261221.1641 | 21 Dec 2026 | Conify | Event page: tip to reserve a ParkBee space beforehand (EN/NL) | not yet uploaded |
| 1.3.20261221.1708 | 21 Dec 2026 | Conify | For live: current event page, Knime pages as on 18 Dec (today's Knime draft left out). Built from branch release/event-without-knime-draft | not yet uploaded |

Versions before these were uploaded by Claude during the build phase and are not
listed individually; the plugin version in WordPress shows which one is running.

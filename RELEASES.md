# Releases — what is live, and how a new version gets there

**From 19 Nov 2026 releases come from GitHub.** A change is made in a pull request,
approved by a second person and merged; GitHub then builds and tests the plugin and
publishes a release for each site that changed:
<https://github.com/jorishill620/conify-coney-websites/releases>. The release notes
say what changed and whether a page was added or removed. WordPress shows the release
as a normal plugin update (once the token is set, see `HOW-TO-CHANGE-THE-WEBSITE.md`).

| Site | Version range | Plugin | Staging | Live |
|---|---|---|---|---|
| Conify | `1.3.*` | conify-site | stage2.conify.nl | www.conify.nl |
| Coney Solutions (live content) | `1.0.*` | coney-site | | www.coneysolutions.nl |
| Coney Solutions (rebrand draft) | `1.1.*` | coney-site | stage1.coneysolutions.nl | (replaces the live one when approved) |
| processmining.nu | — | pm-site | | processmining.nu (source not yet in this repository) |

GitHub Releases is now the log of what was built. This file keeps the history
before that, and the table below says what was **seen running** on each site.

## Installing a new version

1. wp-admin → **Plugins** → *Controleer op updates* under the plugin → **Nu bijwerken**.
   Staging installs updates by itself, within about 12 hours; click to get it now.
2. Open the page that changed and check it.
3. Only when the release notes say pages were added or removed: admin menu →
   **Conify Site** (or **Coney Site**) → **Verbind alle pagina's opnieuw**.

Staging first, always. Live only after staging is checked.

Fallback, if updates from GitHub do not work: download the `.zip` from the release
page, then **Plugins → Plugin toevoegen → Plugin uploaden → Huidige vervangen door de
geüploade**.

## Going back to an earlier version

Download the `.zip` of the earlier release from the releases page and upload it as in
the fallback above. The Undo button on the setup screen stays available as well: it
puts every page back on the old Beaver Builder design.

## Seen running (checked in the page source)

| Site | Version | Checked |
|---|---|---|
| www.conify.nl | 1.3.20261106.1440 | 19 Nov 2026 |
| stage2.conify.nl | 1.3.20261113.1535 | 19 Nov 2026 |
| www.coneysolutions.nl | 1.0.20261030.1607 | 19 Nov 2026 |
| stage1.coneysolutions.nl | 1.0.20261109.1144 (rebrand draft; newer drafts are 1.1.*) | 19 Nov 2026 |
| processmining.nu | pm-site 1.0.20261019.1040 | 19 Nov 2026 |

The "Uploaded to" column in the log below was not kept up after September 2026;
the table above is the correction.

## Log

Newest first. The version number is also the plugin version shown in WordPress.

| Version | Date | Site | What changed | Uploaded to |
|---|---|---|---|---|
| 1.0.20261106.1351 | 6 Nov 2026 | Coney | Rebrand draft: hero logo stream uses white, background-free logos in equal-sized boxes | not yet uploaded |
| 1.0.20261109.1113 | 9 Nov 2026 | Coney | Rebrand draft: Conify band only on Diensten and Over ons; removed from Advies, Training and three use-case pages | not yet uploaded |
| 1.0.20261109.1144 | 9 Nov 2026 | Coney | Rebrand draft: new Use cases page (18 use cases, filter), homepage and service-page use-case sections; six old use-case pages replaced by one. Needs "Verbind alle pagina's opnieuw" | stage1 (seen 19 Nov) |
| 1.0.20261109.1441 | 9 Nov 2026 | Coney | Rebrand draft: less white space under the Shurgard story and processmining.nu band on the homepage (no new pages) | not yet uploaded |
| 1.0.20261211.1422 | 11 Dec 2026 | Coney | Rebrand draft: homepage tiles Advies / Realisatie / Training get a glow behind the screen, the screen running off the bottom edge, two floating labels each and a pill eyebrow (option A; no new pages) | not yet uploaded |
| 1.0.20261211.1424 | 11 Dec 2026 | Coney | Rebrand draft: homepage client logos back to the live site's still row on a white strip under the hero (sliding banner removed; no new pages) | not yet uploaded |
| 1.0.20261211.1427 | 11 Dec 2026 | Coney | Rebrand draft: new processmining.nu tile above Advies (same style as the service tiles, black and purple); the processmining.nu band under the use cases removed (no new pages) | not yet uploaded |
| 1.0.20261211.1512 | 11 Dec 2026 | Coney | Rebrand draft: Shurgard client story redesigned (logo, story, three steps, quote card) on the homepage and Use cases page (no new pages) | not yet uploaded |
| 1.0.20261211.1532 | 11 Dec 2026 | Coney | Rebrand draft: full Shurgard testimonial removed from the homepage (repeated the client-story quote; no new pages) | not yet uploaded |
| 1.0.20261211.1633 | 11 Dec 2026 | Coney | Rebrand draft: use-cases hero illustration, the disc outlines now move with their discs instead of drifting apart (no new pages) | not yet uploaded |
| 1.0.20261106.1329 | 6 Nov 2026 | Coney | Rebrand draft, homepage: client logos as a moving stream inside the hero, stat band directly under the hero, new "Onze belofte" title, use cases ("Welke problemen lossen wij op?") moved under the Training tile, Conify band removed from the homepage | not yet uploaded |
| 1.0.20261104.1634 | 4 Nov 2026 | Coney | **Rebrand draft** (built on the live-content site): Diensten = Advies, Realisatie, Training, processmining.nu; software and Implementatie pages removed, old addresses redirect to conify.nl; illustrated heroes, per-page accents, coloured cards, stat band. Needs "Verbind alle pagina's opnieuw". Placeholders (.todo) still on the homepage | not yet uploaded |
| 1.0.20261030.1607 | 30 Oct 2026 | Coney | Control & Risk Monitoring visual: date counts in whole days | live (seen 19 Nov) |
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

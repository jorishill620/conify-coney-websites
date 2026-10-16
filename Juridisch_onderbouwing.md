# Juridisch page: what changed, why, and what is still open

Prepared 9 Oct 2026 for stage2.conify.nl/juridisch/. New page text: `Juridisch_nieuwe_tekst.html`.
Not legal advice. I am not a lawyer; the points marked "confirm" should be checked by you or the company's lawyer.

## 1. Removed
| Removed | Why |
|---|---|
| Precisely (Data360 Analyze) + its EULA link | Not sold anymore: absent from the new site, CLAUDE.md and the 24 Sep fact-check |
| dab (AnalyticSuite, Nexus) | Same |
| MEGA (HOPEX) | Same |
| "Diligent GTC voor Nederland en België" (cm.diligent.com PDF) | Dead concept: Diligent now publishes one General Terms and Conditions document (dated 2 Feb 2026) and a Product Terms page. No NL/BE variant exists |
| "HighBond" product-terms PDF | Replaced by the current Diligent Product Terms page (lists Diligent One Platform and ACL Analytics) |
| "Guidance" blocks with yellow/blue buttons | Replaced by one plain list per supplier |

Caveat: customers who bought Precisely, dab or MEGA products earlier still have contracts under those terms. Keep the old PDFs/links in the archive; nothing on the public page needs to point to them.

## 2. Added
- **Company identification** for both legal entities (art. 3:15d BW lid 1: identity and address, email, trade register + number, BTW-id; Ondernemersplein adds statutory name, trade name, statutory seat). The old page and the whole site footer show no KvK or BTW number.
- **Current suppliers**: Diligent, 3rdRisk, KNIME, Process.Science, Evidant, with the correct legal entity and working links.
- Website disclaimer, intellectual property and trademark notice, link to the privacy statement.
- "Terms sent free on request" (good practice for deposited terms).

## 3. Needs you before this goes live
1. **BTW numbers (2x)**: not publicly findable. Take them from an invoice. The page contains two visible placeholders `[BTW-nummer ... invullen]`. Do not publish with them.
2. **KvK numbers**: Conify Technology B.V. 90297296 and Coney Solutions B.V. 34218805 come from company.info, not from the KvK itself. Check against a KvK extract. Same for "statutaire zetel: Haarlem".
3. **"Conify" as trade name**: company.info lists only "Coney Solutions B.V." as trade name for 34218805. If Conify is not registered as a handelsnaam on Coney Solutions B.V., register it. The old page and Ondernemersplein both assume it is.
4. **NLdigital 2020 vs 2025 (CEO decision).** NLdigital published the **NLdigital Voorwaarden 2025** (8 Oct 2025; new chapters on compliance, cybersecurity, data sharing, AI). Reports say it replaces the 2020 version but the 2020 terms stay valid. The cover says deposited at Rechtbank Midden-Nederland, locatie Utrecht. I kept 2020 because that is what Conify's offers and PDFs say today and changing it changes your contract terms with customers. NLdigital recommends moving to 2025. If you move: replace both PDFs (members can download free, non-members order them), and use this text in section 2:
   > Op al onze aanbiedingen en overeenkomsten zijn de NLdigital Voorwaarden 2025 van toepassing. Dat geldt voor nieuwe aanbiedingen en overeenkomsten van Conify Technology B.V. en Coney Solutions B.V. (handelsnaam Conify) vanaf [datum]. Op eerdere overeenkomsten blijven de toen overeengekomen voorwaarden van toepassing. De voorwaarden zijn gedeponeerd bij de Rechtbank Midden-Nederland, locatie Utrecht. Op verzoek sturen wij ze kosteloos toe.
   Confirm Conify is allowed to publish the PDFs (NLdigital membership).
5. **Statements about your practice** I could not verify and you should confirm: "welke voorwaarden gelden staat in je offerte of overeenkomst" (section 3); terms applied since 1 Feb 2022 (carried over from the old page).
6. **KNIME line**: BACKLOG.md still has the open question whether Conify is a KNIME reseller. KNIME's public terms are website terms of use, not a Business Hub licence. Keep the line only if KNIME is sold through Conify.
7. **Evidant**: no public customer terms found, so the page refers to your offer/contract. If Evidant has standard terms, add the link.
8. **Vendor spelling**: the vendor's legal name is "process.science GmbH & Co. KG" and the site writes Process.Science; fact-check item PS-1 asks you to pick one spelling site-wide.

## 4. Outside this page but a bigger legal risk: the privacy statement
I could only read the old backup of the privacy page, not the live one. Check the live version for: contact address `connect@conify.nl` (everything else uses info@conify.nl); lists "geslacht" and "locatiegegevens" as collected data; says visitor profiles are built for personalised offers ("profiling"), which needs a clear legal basis and, for cookies, consent; no named processors; the README also notes Google Fonts CDN sends visitor IPs to Google (self-host the fonts) and analytics is not installed yet. I can rewrite it next if you want.

## 5. How to publish
I do not log in to WordPress. Open the Juridisch page in wp-admin (staging first), replace the text with the contents of `Juridisch_nieuwe_tekst.html`, and keep the template "Conify – Tekstpagina". Tell me when it is up and I will read the staging page back and check it.

## Sources
- Art. 3:15d BW: https://wetboekplus.nl/burgerlijk-wetboek-boek-3-artikel-15d-dienst-informatiemaatschappij/
- Ondernemersplein, business correspondence/website rules: https://ondernemersplein.overheid.nl/wetten-en-regels/regels-voor-bedrijfscorrespondentie/
- NLdigital 2025 announcement: https://www.dutchitchannel.nl/news/714277/nldigital-publiceert-geactualiseerde-standaardvoorwaarden-voor-ict-sector
- NLdigital Voorwaarden 2025 (cover, deposit statement): https://zeroplex.nl/wp-content/uploads/NLdigital-Voorwaarden-2025-NL.pdf
- Diligent legal: https://www.diligent.com/legal , GTC https://www.diligent.com/legal/governance-cloud-terms-conditions , product terms https://www.diligent.com/legal/product-terms
- 3rdRisk terms: https://www.3rdrisk.com/legal/terms (3rdRisk Solutions B.V., Muiden, KvK 76517292; terms last updated 3 Apr 2023)
- KNIME: https://www.knime.com/legal , https://www.knime.com/privacy
- Process.Science legal notice: https://www.process-science.com/legal-notice
- KvK data: https://companyinfo.nl/organisatieprofiel/ontwerpen-van-computerprogrammas/conify-technology-b-v-haarlem-90297296 , https://companyinfo.nl/organisatieprofiel/activiteiten-op-het-gebied-van-computerconsultancy-en-beheer-van-computerfaciliteiten/coney-solutions-b-v-haarlem-34218805-000019195044
- Internal: BACKLOG.md, CLAUDE.md, Conify_stage2_factcheck.pdf, Conify Old Website Backup/juridisch

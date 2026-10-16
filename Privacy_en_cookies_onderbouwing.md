# Privacyverklaring + cookies: findings, decisions, and what must change on the site

Prepared 9 Oct 2026. New text: `Privacyverklaring_nieuwe_tekst.html`. Not legal advice; I am not a lawyer.

## 1. Do we need to add cookies? Yes: a consent banner, or remove the trackers

I loaded stage2.conify.nl (home, contact, maak-een-afspraak) and the live www.conify.nl in a browser and checked what happens on first visit, before any click:

| What | Where | Problem |
|---|---|---|
| **Google Analytics 4** (`G-JRHR8V3TPN`) sets cookies `_ga` and `_ga_JRHR8V3TPN` immediately | every page, staging and live | No banner, no consent. Cookie-law violation (art. 11.7a Telecommunicatiewet) plus AVG |
| **Google Fonts** loaded from fonts.googleapis.com / gstatic.com | every page | Visitor IP goes to Google without a legal basis. A German court (LG München I, 20 Jan 2022, 3 O 17493/20) awarded EUR 100 for exactly this |
| **Google reCAPTCHA** on the contact and newsletter forms | /contact/ | Loads Google scripts and cookies; needs consent, or removal. Gravity Forms Zero Spam is already installed |
| **Microsoft Bookings** iframe | /maak-een-afspraak/ | Third-party content; Microsoft can set its own cookies on load |
| `sessionStorage` key `conify-match` | keuzehulp | Functional only, stays on the device: no consent needed, but mention it |

The rule (art. 11.7a Tw, as summarised by secondary sources; I could not open the statute text itself): storing or reading anything on a visitor's device needs prior consent, except strictly necessary items and analytics with very low privacy impact. Marketing/tracking is never exempt. GA4 is generally treated as needing consent; its default setup is not exempt. A valid banner must offer "weigeren" as prominently as "accepteren", no pre-ticked boxes, and withdrawal must be as easy (a footer link). Fines: up to EUR 900k (Tw) and AVG fines on top.

The EU "Digital Omnibus" (proposed 19 Nov 2025) would loosen this but is only a proposal. It changes nothing today.

**Choose one:**
- **A. Keep GA4 with a consent banner.** A WordPress consent plugin (Complianz, CookieYes, Borlabs or similar) that blocks GA4 and the Bookings iframe until the visitor accepts, with a "Cookie-instellingen" footer link. The new privacy text is written for this option.
- **B. No banner.** Remove GA4 and use cookie-free analytics (Plausible or self-hosted Matomo, set up cookie-free), self-host the fonts, drop reCAPTCHA, make Bookings click-to-load or a plain link. Then only functional storage remains and no banner is needed. Less friction on a design-led B2B site and no consent-rate loss. If you pick B, delete the "Analytisch" and "Ingesloten content" blocks in section 7 of the text and say "wij gebruiken geen tracking cookies".

My recommendation: B, unless someone actually reads GA4 reports weekly. Either way the current state (trackers with no consent) must not stay live. **The live site has this today too.**

## 2. What was wrong with the old privacy statement (dated 18-01-2024)
| Old text | Problem | New |
|---|---|---|
| Controller "Conify Technology bv"; contact `connect@conify.nl` | Rest of the site uses info@conify.nl; no KvK; ignores that the Bookings agenda lives in Coney Solutions' Microsoft tenant | info@conify.nl, KvK, Coney Solutions named as processor for the agenda |
| Collects gender, location data, payment/credit card data, interest taxonomies | Site collects none of that. Over-collection claims are themselves a GDPR problem | Only what the forms and tools actually take |
| Builds "persoonlijke profielen" and profiling with taxonomies | Not done; would need consent/legal basis | Replaced with "wij profileren niet" |
| No legal bases | AVG art. 13 requires the basis per purpose | Basis per situation |
| "Third parties" with no names | Google and Microsoft are recipients | Named, plus categories |
| Cookies: "functional, analytical and tracking may be used; email us" | Must say which cookies, purpose, duration, consent | Cookie list with names, durations and consent status |
| No international transfers | Google/Microsoft involve the US | Section 5 |
| Retention "no simple period" | Needs periods or criteria | Concrete periods (see 4) |
| Reply to requests "within four weeks" | Legal deadline is one month (AVG art. 12) | One month |
| Title "Privacy Policy", slug `/privacy-policy/` | Dutch audience, footer says Privacyverklaring | Rename title; keep the slug (redirects exist) |

## 3. Do these BEFORE publishing the new text
1. Consent banner for GA4 + Bookings (option A) or removal (option B).
2. Self-host the fonts (Montserrat, IBM Plex Sans, IBM Plex Mono). Already on the README's launch list. I can do this in the plugin build and hand you the new `.zip`.
3. Remove reCAPTCHA from forms 1 and 49 (keep Zero Spam), or put it behind consent. The text says no Google scripts load without consent.
4. Make the "Cookie-instellingen" footer link exist (option A).

## 4. Things I assumed. Confirm or tell me the real answer
- **Retention**: 12 months for contact requests/appointments; GA4 14 months (set the property to 14, not 2, if you want to match; "max 14" is true either way). Newsletter until unsubscribe. Fiscal 7 years is the legal rule.
- **Newsletter tool**: the form's backend is not visible from outside. The text names categories only. If it's Mailchimp, HubSpot, etc., add it by name and sign a processor agreement.
- **Hosting provider and server logs**: text says the host logs IP/browser temporarily. Name the host if you want.
- **Processor agreements** exist with Google (accept the Data Processing Terms in GA4 admin), Microsoft, hosting, newsletter tool, and an intra-group arrangement between Conify Technology and Coney Solutions for the agenda. I cannot see these. If they don't exist, sign them.
- **GA4 settings**: Google Signals off, ad personalisation off, no user-ID, retention 14 months. Check in GA4 admin.
- **Cookie durations** `_ga` / `_ga_<ID>` = up to 2 years (from Google's documentation as I know it; verify in the banner plugin scan).
- **Contact form's newsletter radio** ("Inschrijven voor de Conify nieuwsbrief? Ja/Nee"): must default to Nee (not pre-ticked). Check on the form.
- `connect@conify.nl`: if it still exists and is used in newsletters/footers, forward it to info@ or change those places.
- Coney Solutions' own site has its own privacy page (`CS Full Website/.../privacy.html`); it needs the same review. Say if you want it.

## 5. How to publish
Same as the Juridisch page: I don't log in to WordPress. Paste the HTML into the "Privacy Policy" page on staging (template "Conify – Tekstpagina"), rename the title to "Privacyverklaring". Tell me when it's up and I'll read it back.

## Sources
- Browser inspection of stage2.conify.nl and www.conify.nl, 9 Oct 2026 (cookies, scripts, forms, iframes). Plus site code: `C Full Website/Website Code/` (conify.js, viz.js, maak-een-afspraak.html, contact.html)
- Cookie rules 2026 (secondary source): https://www.legiscope.com/blog/cookiewet-telecommunicatiewet-2026.html
- Digital Omnibus is a proposal only: https://ddma.nl/kennisbank/wat-de-digital-omnibus-voor-jou-verandert-cookiewet-2-4/
- GA4 and consent (blog, April 2024; no official AP statement on GA4 found): https://privacy-web.nl/en/nieuws/google-analytics-cookies-plaatsen-zonder-toestemming-mag-dat/
- Google Fonts ruling: https://www.it-recht-kanzlei.de/abmahnungen-google-web-fonts.html
- Old statement: stage2.conify.nl/privacy-policy/ and www.conify.nl/privacy-policy/ (both "Laatste wijziging: 18-01-2024")
- Not fetched, from my own knowledge of the regulation: AVG art. 6, 12, 13 and 44-46. I could not open art. 11.7a Tw or the AP's own pages, so the statute and AP guidance should be checked by someone who can.

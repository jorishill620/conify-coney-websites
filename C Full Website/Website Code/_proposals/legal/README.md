# Juridisch and Privacyverklaring — page text ready to paste

Both pages live in WordPress, not in `_src/`: they use the template
**Conify – Tekstpagina**, which shows the WordPress page's own title and text in
this design. So the text below is pasted into the page editor, not built.

| File | What it is |
|---|---|
| `juridisch.html` | The body of `/juridisch/`. Keep the page title "Juridisch". |
| `privacyverklaring.html` | The body of `/privacy-policy/`. Change the page **title** to "Privacyverklaring", keep the **slug** `/privacy-policy/` so existing links and redirects keep working. |
| `preview-juridisch.html` | The same text rendered in the design, to read before pasting. Not part of the site. |
| `preview-privacyverklaring.html` | Same, for the privacy statement. |

Open a preview with the dev server running:
`http://localhost:4321/_proposals/legal/preview-juridisch.html`

The source research is in the repository root of the working folder:
`Juridisch_nieuwe_tekst.html`, `Juridisch_onderbouwing.md`,
`Privacyverklaring_nieuwe_tekst.html`, `Privacy_en_cookies_onderbouwing.md`.
Neither document is legal advice.

## Before either page is published

**Juridisch** — fill in the two `[BTW-nummer ...]` placeholders. They are visible
in the text on purpose.

**Privacyverklaring** — the text describes a site that asks for consent before
loading Google Analytics and the Bookings agenda, and that has a
"Cookie-instellingen" link in the footer. None of that exists yet. Either build
it (option A in `Privacy_en_cookies_onderbouwing.md`) or choose option B — drop
the trackers — and remove the "Analytisch" and "Ingesloten content" blocks from
section 7.

Checked on 9 October 2026: every outbound link on both pages answers 200.

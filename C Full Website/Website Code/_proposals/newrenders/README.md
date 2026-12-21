# Product windows as the developers delivered them

The six files here are the original deliveries, unchanged. Keep them: when a new
version arrives, diff it against the file here before pasting it over the
partial.

| Delivered file | Lives on the site as | Scoped to | Drawn at |
|---|---|---|---|
| `KNIME.html` | `_partials/renders/knime.html` | `.cf-kn` | 1024 × 576 |
| `DiligentOnePlatform.html` | `_partials/renders/diligent.html` | `.cf-d1` | 1200 × 750 |
| `ACL.html` | `_partials/renders/acl.html` | `.cf-acl` | 1385 × 821 |
| `ProcessScience.html` | `_partials/renders/process.html` | `.cf-ps` | 1390 × 845 |
| `Evidant.html` | `_partials/renders/evidant.html` | `.cf-ref` | 1200 × 606 |
| `3rdRisk.html` | `_partials/renders/3rdrisk.html` | `.cf-rr` | 1280 × 830 |
| `PolicyManager.html` | `_partials/renders/policy.html` | inline SVG, no script | 1280 × 830 |

`PolicyManager.html` (October 2026) is the seventh, and the only one that is a
plain inline SVG rather than a scaled `.cf-*` component. It needs no scaler and
no script; `css/conify.css` section 11 scopes its `svg` rule to the direct child
so the window's nested icon `<svg>`s keep their sizes.

Each window is drawn at a fixed pixel size and scaled to its container by
`--cf-s`. The scaler ships with every delivery; on the site it lives once, in
section 07a of `js/conify.js`, because a page shows up to eight windows.

`KNIME.html` is history since December 2026: `_partials/renders/knime.html` is
now Conify's own drawing of the Knime Gravity platform (one inline SVG, after
knime.com/platform), so do not paste the old delivery back over it.
The delivery lives on as `_partials/renders/knime-desktop.html` (scoped to
`.cf-kd`), shown in the Analytics Platform tab on the Knime page.

## What was changed on the way in

Each partial's header lists its own changes. In short:

- **The fonts are files.** Every delivery embedded its typefaces as base64 —
  452 KB across the six. A page shows five to eight windows, so the homepage
  alone would have carried roughly 400 KB of font data inline, uncacheable, on
  every visit. They are now seven files in `assets/fonts/`, fetched once and
  shared by the whole site.
- **3rdRisk's world map is a file.** 125 KB of inline path data, on four pages
  and twice on two of them. It is `assets/renders/3rdrisk-world.svg` now, which
  took that window from 139 KB to 23 KB. Its colours were static, so they are
  baked into the file.
- **ACL's built-in caption is removed** and its box tightened from 868 to 821px
  high, as the delivery's own comment suggests, because our pages carry the
  note themselves through `.repnote`.

## How they sit on the page

Each window goes inside the site's `<figure class="device">`, which supplies the
rounded corners and the drop shadow, and swaps to a deeper shadow on dark
sections. The windows' own corners and shadows are suppressed there (section 11
of `css/conify.css`) so all of them read as the same kind of object — four of
them draw their own frame, Diligent and Evidant draw none, and a shadow tuned
for a light page is invisible on navy.

`build.py` emits each window's `<style>` once per page rather than once per
instance.

## Putting a new version in

1. Drop the new file here, replacing the old one.
2. Copy the component into the matching partial, keeping its header comment.
3. Redo the changes that header lists — at minimum, the fonts.
4. `python3 _partials/wordpress.py`, then check the page.
5. Look at the gallery close-ups on that product's page: they are `.zoomcrop`
   boxes aimed at a region of the window, and a new layout moves what they show.

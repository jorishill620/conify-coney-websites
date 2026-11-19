# CLAUDE.md — Conify & Coney project context

Context for Claude when working in this folder. Joris is improving/rebuilding two B2B sister-company websites: **Conify.nl** and **Coney Solutions** (coneysolutions.nl). Default all advice to a business standpoint. Communication in English; website copy is Dutch.

## Coney Solutions — positioning (important)
- Coney Solutions is being rebranded as a **consultancy & support** company: data-analyse, process mining, data-driven GRC.
- **All software/technology selling moves to Conify** — tool licenses, implementation of purchased tools, and tool-specific training (Diligent, KNIME, Process Science, ACL). Keep these OFF the Coney Solutions site and route every technology/licensing/tool intent to Conify (footer, a "two organisations" section, the "Software nodig?" band, the Over ons flyout and mobile menu). No top bar above the header: Joris removed it (Sept 2026).
- Services that stay (tool-independent, framed as advice/support): Advanced Analytics ondersteuning, Process Mining ondersteuning, Data-driven GRC, Academy (knowledge-sharing workshops/trainings).
- Audiences: finance & administratie, internal audit, accountancy, risk & compliance.
- Working models: insourcing (own secured environment) + co-sourcing (on client location); "not a long-term detacheerder" — transfer knowledge so the client becomes self-sufficient.
- Proof points: clients Shurgard, Centric, Rabobank; testimonial Benoit Bohy (Shurgard); founded 2005.

## Making changes to the Conify site
Use the **`conify-website` skill** (`.claude/skills/conify-website/`). It holds the
folder map, the build and plugin pipeline, the standing rules (no WordPress login,
no invented claims, redirects off until approved) and the traps that have already
cost time. Invoke it with `/conify-website` or just start working on the site.

## Technical direction
- The new coneysolutions.nl is being built **OFF WordPress** as a static site (Conify.nl stays on WordPress).
- Why: cheaper hosting, and Joris briefs changes to Claude directly instead of paying a developer.
- Recommended stack: static-site generator (Astro or Eleventy) → Cloudflare Pages / Netlify; Markdown content; Formspree/Netlify forms; multilingual nl default + `/en/` added once Dutch is approved.
- Trade-off: no built-in editor after leaving WordPress — mitigate with briefed edits, then a free git-based CMS (Decap/Sveltia) later if needed.

## Brand specs
- Fonts (both sites): headings **Montserrat**, body **IBM Plex Sans**.
- Coney Solutions colors: backgrounds `#212c56` (navy) & `#ffffff`; main accent `#b8131a` (red); backup accent `#f37837` (orange); signature gradient red→orange.
- Conify colors: navy/white background; main accent `#fcc00a` (yellow); backup accent `#f37837` (orange).

## Assets in this folder
- **Current Coney site (Sept 2026): `CS Full Website/Website Code/`** — built on the Conify system (`C Full Website/Website Code/`) in Coney colours; edit `_src/` + `_partials/`, run `python3 _partials/build.py`. Its README lists open items. Older Coney drafts (`Draft Full Website`, `Full Website`, `Website v2`) and the style guide below are reference only.
- `Style Guide/coney-styleguide.html` + `coney-design-system.css` — production design system (single source of truth; import this CSS on every page, change tokens not per-page values). Includes Stripe-inspired components Joris liked: `.window` (computer window with live data), `.codeblock`, `.glowband` (navy + red glow).
- `Style Guide/Example Style Guides/` — three explored directions: Editorial (A), Bold Geometric (B), Stripe-style (C).
- Build plan and page drafts (homepage, Diensten overview, Advanced Analytics) were produced in the working session.

## Where this project lives
- Private GitHub repository: `https://github.com/jorishill620/conify-coney-websites` (off-site backup + access for colleagues). Clone it and work in the clone; push after every batch of changes.
- The large archive folders (old-site backup, image library, screenshots) are deliberately not in it; see `.gitignore`.

## Deploying to WordPress (rule, updated Nov 2026)
- **Claude does not log in to WordPress.** No wp-admin, not on staging, not on live.
- **Every change goes through a pull request.** Work on a branch, build, run the checks, push, open a pull request that says what changed, which pages to check and whether a page was added or removed. Never push to `main`.
- After a merge, GitHub (`.github/workflows/sites.yml`) builds, tests and publishes a release per changed site; WordPress shows it as an update. Do not hand over `.zip` files any more unless asked: the release is the hand-over.
- Several people now ask for changes, not only Joris. The rules here and in the `conify-website` skill hold for everyone: no invented claims, Coney/Conify positioning, staging first. Changes to positioning or to open CEO decisions in `BACKLOG.md` need Joris or the CEO; say so in the pull request rather than deciding.
- Shared plugin code (GitHub updates, notice bar, staging noindex) lives in `_shared/wordpress/`; it is copied into all three plugins. Its real-WordPress test: `bash _shared/tests/run-wordpress-test.sh` after the three builds.
- Version ranges: Conify `1.3.*`, Coney live `1.0.*`, Coney rebrand draft `1.1.*`. Keep them; the updaters depend on them.
- Team guide: `HOW-TO-CHANGE-THE-WEBSITE.md`. Release history: GitHub Releases (`RELEASES.md` holds the history before Nov 2026).

## Working preferences
- **No emojis as icons.** Use inline line-style SVG icons (Feather/Lucide style: 2px rounded strokes).
- Concise, direct communication; minimal fluff.
- Improve/rewrite thin Dutch copy rather than translating it as-is; translate the improved version for the English rollout.
- Stakeholders: CEO sets priorities; colleague Michael involved in multilingual decisions.

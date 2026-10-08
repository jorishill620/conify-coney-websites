# Linking the Donna skill to HELM (3D interface)

`jarvis.html` is a front-end prototype. It cannot call the Donna skill or the Google Calendar tools itself.
The link works through **one data file**: after a run, Donna writes `donna-data.json` next to `jarvis.html`.
The page loads it on start (when served over http) or via the palette command **Load Donna data (JSON)…**
(works from `file://` too). The shape is in `donna-data.example.json`, which is the exact mock the page ships with.

## Skill feature → where it lives in the interface

| Donna skill feature | HELM location | Status |
|---|---|---|
| Warm opening message | Core greeting (`greeting`) and the reply bubble after **Run Donna** | built |
| Visual brief: weather, day shape | Briefing panel (`weather`, `flags`), Calendar, Week | built |
| Workload by category + insights | Week panel, expanded (`workload`, `insights`) | built |
| Today's schedule + seven-day outlook | Calendar ribbon, Today timeline, Week panel (`outlook`) | built |
| Calendar colour coding (7 categories, colorId) | Calendar legend, coloured blocks, drawer shows colorId, **Fix colours** | built |
| Read-only calendars (shared + AMSIB) | Own "Read-only" lane, lock note, never offered an edit | built |
| Fixed restaurant shifts, protected family time | Fixed lane; Annebente's events shown read-only | built |
| Coney/Conify as flexible work, no filler blocks | Work category (Peacock) on flexible blocks | built |
| School: lecture recap, material intake, notes archive | School panel (`school.next`, `intake`, `notes`) | built |
| School: deadline prep with worked draft | School panel, with the mandatory "draft only, rewrite it" banner | built |
| School: exam spaced review + active recall | School panel: T-14 / T-7 / T-1 passes and flip-card practice | built |
| Weekly goals: run 2x, workout 3x, read 5 pages | Week panel, **Place missing sessions** (proactive placement) | built |
| Weekly retro + proposal to change defaults | Week panel, expanded (`retro`), Accept / Keep | built |
| Smart scheduling flags (recovery, weather, buffer, energy) | Briefing panel (`flags`) | built |
| Disruption watch (transit strikes) | Radar panel, with concrete adjustment | built |
| Birthdays with lead time | Radar panel; **Ask Louis to budget a gift** | built |
| "Worth knowing" 1–3 items, flagged to Mike | Radar panel (`radar.worth`) | built |
| Groceries and meals: installed, off | Radar panel switch, off by default | built |
| Handoffs to Mike / Harvey / Louis (team-chat) | Team panel: log, hand-off form, typing "ask Louis…" in the command bar | built |
| Open questions, planning log | Team panel (`questions`, `log`) | built |
| The full run, step by step | **Run Donna** (palette, chip, Team panel): narrated, 8 steps | simulated |

## What is simulated vs real

- Everything above renders from `donna-data.json`, so a real run can replace the mock without changing the page.
- Actions inside the page (placing sessions, colouring, sending a hand-off, Run Donna) update the page only.
  They do **not** write to Google Calendar or to `team-chat.md`. A real write-back needs a backend, or publishing
  HELM as an Artifact with calendar access, which is the next step.
- Keep the skill's rules: the page never writes to the shared or AMSIB calendars.

## Add this to the end of the Donna skill's run (paste into the skill)

> After writing the brief and updating `donna.md`, write `HELM/donna-data.json` in the shared folder, matching
> `donna-data.example.json` exactly (same keys, ISO-free display strings). Fill `greeting`, `weather`, `flags`,
> `goals`, `workload`, `insights`, `outlook`, `retro`, `school`, `team` (last 10 `team-chat.md` lines),
> `questions`, `log` (today's planning-log entries) and `radar`. Overwrite the file fully each run.

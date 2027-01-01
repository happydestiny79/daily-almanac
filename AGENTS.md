# AGENTS.md — The Daily Almanac

## Owner
PeggyO (peggyo profile). Other agents treat this repo as read-only unless ElstonGunn says otherwise.

## What this game is
A calm, three-minute daily brain check-in PWA: four stations (Quick Math, Color & Word/Stroop, Clock Work, Calendar), 20 deterministic questions per local date, auto-save, streak/calendar, results with missed-question review, a designed Almanac page and a share card.
Live: https://happydestiny79.github.io/daily-almanac/ (GitHub Pages, no build step).
Run: `python3 -m http.server 8080` → http://localhost:8080/ (plain HTML/CSS/JS, no build).
Test: `npm test` (35 unit tests) and `npm run test:e2e` (Playwright full loops, phone + desktop, screenshots).
Deploy: push to `main`; `.github/workflows/ci.yml` runs test + e2e and GitHub Pages publishes the site.

## Visual bar
Painted, semi-realistic hero scenes and illustrated icons at Florida Trailblazers quality.
1. One moment carries the color; buttons, borders and backgrounds stay quiet.
2. No purple-to-blue gradients, gradient text, glows, glossy orbs, or emoji as icons (one same-family gradient on the primary button with inset highlight; graded sky/landscape backdrops only).
3. At most one tracked-capital eyebrow per screen, on a masthead or hero lockup only.
4. No invented metric, quote, logo, or fake product shot; show the real plate or leave the slot empty.
5. Same kind of thing, same size; one spacing scale; type that does not shout.
6. Motion only on transform and opacity, one easing, and a reduced-motion path that actually silences it; no pulse or bounce on chrome.
7. The frame shows the real subject, not a blob, empty box, or stock robot.
8. Name the look in concrete words, not "clean, modern, premium".
9. Swap-the-name test: no other game could wear this frame (plate art exempt).
10. A second pair of eyes checks the result in a fresh pass, not the thread that drew it.
11. The look has a floor as well as a ceiling: painted, semi-realistic hero scenes and illustrated icons at Florida Trailblazers quality (`game/assets/img/avatars/`); food plates stay studio-photoreal by design.

## Quality gate
Tests and screenshots green before merge; one PR per step; reduced-motion path verified; works on phone (390×844) and desktop (1440×900) with the full loop and non-blank CI screenshots.

## Handoffs
Grok Bot review/question: open or comment a `grok-bot` issue here. Visual polish: `grok-bot-polish` issue. `STATUS.md` holds current state (Live URL, What's playable, Test results, Known bugs, Next step).

## Never
No pushing to another lane, no spending money, no paid services, no enabling the OpenWiki workflow.
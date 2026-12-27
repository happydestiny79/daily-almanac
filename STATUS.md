# The Daily Almanac — STATUS

Last updated: 2026-12-27
Project: The Daily Almanac — calm, three-minute daily brain check-in PWA for adults 50+
Live: https://happydestiny79.github.io/daily-almanac/
Repo: `happydestiny79/daily-almanac` (public, Pages from `main` root, legacy build)

## Accepted / locked
- Core loop: onboarding → 20 questions across Quick Math, Stroop, Clock Work, Calendar → results.
- Shipped baseline: calendar, settings/reset, stats, result share, haptics, PWA/Pages offline.
- Privacy policy and Settings → About link (PR #3 merged).
- Almanac pages shelf: home Pages link, newest-first cards, open page/back, responsive grid (PR #6 merged).
- Playwright smoke: fresh onboarding, two-day pages shelf newest-first/open/back, seeded results with four stations/page entry; CI e2e job (PR #8 merged).
- PRs #1–#10 all merged; no open PRs before this one.
- Tests: 25/25 unit (17 engine + 8 storage) via `npm test` → `node --test test/*.test.js`; 4/4 Playwright smoke on mobile via `npm run test:e2e`.
- Treat the existing build as locked; do not restyle or rewrite these areas without an approved slice.

## In review
- Station packs: math adds three-add and multiply-ten; clock adds forward/backward elapsed time; calendar adds forward/backward date arithmetic; 25/25 unit + 4/4 Playwright pass (PR #11).

## Known issues
- No other open defects. Playwright smoke uses seeded data and Chromium; it does not run a full 20-question session or cover WebKit/visual snapshots. New station families are checked by unit generation tests and an e2e generation test, not by completing a session.

## Single next step
- Review/approve PR #11, then add a second station pack and run a small usability test.

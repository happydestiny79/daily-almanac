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
- PRs #1–#9 all merged; no open PRs before this one.
- Tests: 22/22 unit (14 engine + 8 storage) via `npm test` → `node --test test/*.test.js`; 3/3 Playwright smoke on mobile via `npm run test:e2e`.
- Treat the existing build as locked; do not restyle or rewrite these areas without an approved slice.

## In review
- No open PRs.

## Known issues
- No other open defects. Playwright smoke uses seeded data and Chromium; it does not run a full 20-question session or cover WebKit/visual snapshots. Node tests cover engine scoring/storage; DOM coverage is limited to the smoke paths.

## Single next step
- Next approved slice: station packs/variety — add new questions within the existing four stations, keep the daily set near three minutes, and run targeted browser checks.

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
- PRs #1–#6 all merged; no open PRs before this one.
- Tests: 22/22 locally (14 engine + 8 storage) via `npm test` → `node --test test/*.test.js`.
- Treat the existing build as locked; do not restyle or rewrite these areas without an approved slice.

## In review
- This PR: onboarding list numbering fix + the 22 tests wired into GitHub Actions.

## Known issues
- No other open defects. Stroop/clock/calendar question banks are unchanged and untested by
  automation — the 22 tests cover engine scoring and storage, not the DOM.

## Single next step
- Review/approve this PR, then the next approved slice. Candidate: a single Playwright smoke that
  loads the deployed page, clears storage, runs one full 20-question session, and asserts the
  results screen — that would cover the DOM path the node tests cannot.

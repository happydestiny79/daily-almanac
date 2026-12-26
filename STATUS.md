# The Daily Almanac — STATUS

Last updated: 2026-12-26
Project: The Daily Almanac — calm, three-minute daily brain check-in PWA for adults 50+
Live: https://happydestiny79.github.io/daily-almanac/

## Accepted / locked
- Core loop: onboarding → 20 questions across Quick Math, Stroop, Clock Work, Calendar → results.
- Shipped baseline: calendar, settings/reset, stats, result share, haptics, PWA/Pages offline.
- Privacy policy and Settings → About link (PR #3 merged).
- PR #1 STATUS baseline and PR #2 accessible Pattern Stroop are merged.
- Tests: 21/21 (13 engine + 8 storage).
- Treat the existing build as locked; do not restyle or rewrite these areas without an approved slice.

## In review
- Almanac+ store preview: benefits, one-time price, restore state, local demo unlock, and `almanacUnlocked` preservation (PR #4).

## Single next step
- Review/approve PR #4, then run the full 20-question phone regression on merged main and start the next approved slice.

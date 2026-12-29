# Status — The Daily Almanac

_Updated: 2026-12-28 by peggyo_

## Live URL

- Game: https://happydestiny79.github.io/daily-almanac/
- APK: none — Pages only
- Source of truth: `main`, updated in the same PR as the change.

## What's playable

- Fresh onboarding → 20-question daily check-in (Quick Math, Pattern & Word / Color & Word, Clock Work, Calendar) → results → Almanac page.
- Pages shelf, calendar, stats, settings, and the Almanac+ demo store.
- Not playable yet: real store/payment and cloud sync; the store is a local demo.

## Test results

- Suite: `npm test` → 25/25 passing; `npm run test:e2e` → 6/6 passing, including the full 20-question loop.
- CI run: [run 52352312656](https://github.com/happydestiny79/daily-almanac/actions/runs/52352312656) — test/e2e green
- Screenshots: [ready-screenshots artifact](https://github.com/happydestiny79/daily-almanac/actions/runs/52352312656/artifacts) — phone 390×844 and desktop 1440×900
- Live full loop: 20/20, full station titles, Almanac page opens, no overflow.
- Device: not device-tested yet; Playwright iPhone 13 viewport 390×844.

## Known bugs

- No known full-loop defects. Live full loop passes 20/20 with full station titles and no overflow.
- No device-tested defects. Playwright is Chromium at phone width; no WebKit/visual snapshots.

## Next step

- Keep ready issue #14 open for playtest; next slice is a second station pack plus a small usability test.

## Ready gate

- [x] live URL loads
- [x] tests pass in CI
- [x] full loop playable start to finish

When all three are ticked: open **one** issue titled `Ready for playtest` with label `ready-for-playtest`.
Close it the moment work resumes.
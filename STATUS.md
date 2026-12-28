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
- CI run: pending PR #12 checks
- Screenshots: pending PR #12 artifact
- Device: not device-tested yet; Playwright iPhone 13 viewport 390×844.

## Known bugs

- Live build before PR #12 shows short station labels (Math, Pattern, Clock, Calendar); PR #12 switches results to full titles. Reproduce: complete any full check-in and read the By station rows.
- No device-tested defects. Playwright is Chromium at phone width; no WebKit/visual snapshots.

## Next step

- Merge PR #12, deploy, then re-run the live full loop and open the single `Ready for playtest` issue if the gate holds.

## Ready gate

- [x] live URL loads
- [ ] tests pass in CI
- [ ] full loop playable start to finish

When all three are ticked: open **one** issue titled `Ready for playtest` with label `ready-for-playtest`.
Close it the moment work resumes.
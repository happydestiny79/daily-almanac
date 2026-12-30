# Status — The Daily Almanac

_Updated: 2026-12-29 by peggyo_

## Live URL

- Game: https://happydestiny79.github.io/daily-almanac/
- APK: none — Pages only
- Source of truth: `main`, updated in the same PR as the change.

## What's playable

- Fresh onboarding → 20-question daily check-in (Quick Math, Pattern & Word / Color & Word, Clock Work, Calendar) → results → Almanac page.
- Second station pack: percent and rounding math, clock hours, and calendar month-length prompts rotate into the existing four stations.
- Pages shelf, calendar, stats, settings, and the Almanac+ demo store.
- Not playable yet: real store/payment and cloud sync; the store is a local demo.

## Test results

- Suite: `npm test` → 27/27 passing (19 engine + 8 storage); `npm run test:e2e` → 7/7 passing, including mobile and desktop full 20-question loops and the new station families.
- CI run: [run 52457339823](https://github.com/happydestiny79/daily-almanac/actions/runs/52457339823) — test/e2e green
- Screenshots: [ready-screenshots artifact](https://github.com/happydestiny79/daily-almanac/actions/runs/52457339823/artifacts) — phone 390×844 and desktop 1440×900
- Live full loop: 20/20, full station titles, Almanac page opens, no overflow.
- Device: not device-tested yet; Playwright iPhone 13 viewport 390×844 and 1440×900 desktop viewport.

## Known bugs

- No known full-loop defects. Local mobile and desktop full loops pass 20/20 with full station titles and no overflow.
- Live deploy still serves pack 1 until PR #16 merges; pack-2 prompts are not live yet.
- No device-tested defects. Playwright is Chromium at phone and desktop viewports; no WebKit/visual snapshots.

## Next step

- Merge PR #16, deploy, run the live full loop, and re-open `Ready for playtest` only if the gate holds; issue #14 stays closed.

## Ready gate

- [x] live URL loads
- [x] tests pass in CI
- [x] full loop playable start to finish

When all three are ticked: open **one** issue titled `Ready for playtest` with label `ready-for-playtest`.
Close it the moment work resumes.
# Status — The Daily Almanac

_Updated: 2026-12-31 by peggyo_

## Live URL

- Game: https://happydestiny79.github.io/daily-almanac/
- APK: none — Pages only
- Source of truth: `main`, updated in the same PR as the change.

## What's playable

- Fresh onboarding → 20-question daily check-in (Quick Math, Pattern & Word / Color & Word, Clock Work, Calendar) → results → Almanac page.
- Results page: accuracy, elapsed time, per-station breakdown, a missed-question review (your answer vs correct), or an empty review when perfect, a stamp, and an encouraging note.
- Second station pack: percent and rounding math, clock hours, and calendar month-length prompts rotate into the existing four stations.
- Pages shelf, calendar, stats, settings, and the Almanac+ demo store. Opened pages include a collapsible Review missed list when the day has misses.
- Not playable yet: real store/payment and cloud sync; the store is a local demo.

## Test results

- Suite: `npm test` → 27/27 passing (19 engine + 8 storage); `npm run test:e2e` → 8/8 passing, including the new results-review test, mobile/desktop full 20-question loops, and the station families.
- CI run: pending PR #20; merge CI 52902749400 and 52903342136 were green before this slice.
- Screenshots: [previous artifact](https://github.com/happydestiny79/daily-almanac/actions/runs/52902749400/artifacts/18303803299) — phone 390×844 and desktop 1440×900, non-blank (PR #18 build; PR #20 screenshots pending).
- Live full loop: 20/20, full station titles, Almanac page opens, no overflow; live check included pack-2 families.
- Live review check: 19/20 with exactly one review item showing "Your answer" and "Correct", zero overflow.
- Live page review: pending PR #20; local e2e covers one missed item on results and in the opened page.
- Device: not device-tested yet; Playwright iPhone 13 viewport 390×844 and 1440×900 desktop viewport.

## Known bugs

- No known full-loop defects. Local mobile and desktop full loops and the live mobile full loop pass 20/20 with full station titles and no overflow; live wrong-answer review shows one item at 19/20.
- Progress saved before the review change has no review history; results show the empty review rather than a past review.
- No device-tested defects. Playwright is Chromium at phone and desktop viewports; no WebKit/visual snapshots.

## Next step

- Merge PR #20, deploy, verify the page review on live, and re-open `Ready for playtest` only if the gate holds.

## Ready gate

- [x] live URL loads
- [ ] tests pass in CI
- [x] full loop playable start to finish

When all three are ticked: open **one** issue titled `Ready for playtest` with label `ready-for-playtest`.
Close it the moment work resumes.
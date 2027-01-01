# Status — The Daily Almanac

_Updated: 2026-12-31 by peggyo_

## Live URL

- Game: https://happydestiny79.github.io/daily-almanac/
- APK: none — Pages only
- Source of truth: `main`, updated in the same PR as the change.

## What's playable

- Fresh onboarding → 20-question daily check-in (Quick Math, Pattern & Word / Color & Word, Clock Work, Calendar) → results → Almanac page.
- Home uses a ritual strip and numbered, color-coded station rows, with icon tiles in the same station colors; results use color-coded stats and bars, tactile review cards, and a wax-seal stamp; the almanac page uses a ruled margin, red margin rule, and colored station rails. Motion is short and reduced-motion aware.
- Results page: accuracy, elapsed time, per-station breakdown, a missed-question review (your answer vs correct), or an empty review when perfect, a stamp, and an encouraging note.
- Eighth station pack: order-of-operations math, weekday-forward calendar prompts, and an eighth Spiral Stroop pattern rotate into the existing four stations.
- Accessibility pass: modals now trap focus, label their dialog from the visible heading, close on Escape, and return focus to the opener; keyboard play moves focus from answer to Continue and from Continue to the next option/next-station. Service worker cache bumped to v17.
- Pages shelf, calendar, stats, settings, and the Almanac+ demo store. Opened pages include a collapsible Review missed list when the day has misses.
- Not playable yet: real store/payment and cloud sync; the store is a local demo.

## Test results

- Suite: `npm test` → 35/35 passing (27 engine + 8 storage); `npm run test:e2e` → 10/10 passing, including modal focus trapping/labels/focus return, keyboard answer/continue/next-question focus, the new results-review test, mobile/desktop full 20-question loops, and the station families.
- Local visual run: six non-blank screenshots — home, results, and page at 390×844 and 1440×900 — generated in `test-results/ready-*.png`.
- CI run: PR #28 checks green (run 53084421545); merge CI 53089141461 and Pages green. PR #29 checks `test` and `e2e` green (run 53089620278); merge CI 53089755271 and Pages 53089753826 green. PR #31 checks green (run 53090511045); merge CI 53090603034 and Pages 53090601630 green. PR #33 checks `test` and `e2e` green (run 53099018420); merge CI 53099121079 and Pages 53099119851 green. PR #35 checks `test` and `e2e` green (run 53100438811); merge CI 53100591636 and Pages 53100590769 green. PR #37 checks `test` and `e2e` green (run 53101269490); merge CI 53101441043 and Pages 53101439528 green. PR #39 checks `test` and `e2e` green (run 53187286449); merge CI 53187428965 and Pages 53187427520 green.
- Screenshots: [PR #24 artifact](https://github.com/happydestiny79/daily-almanac/actions/runs/53055994597/artifacts/18366988994) — six non-blank states; home captures are the actual home page with ritual strip and four station rows, and results/page are one-miss states at phone/desktop.
- Live visual check: station icons return four station tints, results 19/20 with one review item, almanac sheet opens at top (y≈100), full loop 20/20, zero overflow.
- Live full loop: 20/20, full station titles, Almanac page opens, no overflow; live check included pack-2 families.
- Live third pack: 14 sessions scanned; fraction prompts 3, clock-span prompts 8, calendar-span prompts 2, with no page errors.
- Live keyboard check: answer -> Continue -> next option -> station boundary focused correctly, no page errors.
- Live fourth pack: 14 sessions scanned; ratio prompts 7, clock-unit prompts 1, day-of-year prompts 5, with no page errors.
- Live fifth pack: 40 sessions scanned; money prompts 25, leap-day prompts 1, Wave pattern uses 36, with no page errors.
- Live sixth pack: 50 sessions scanned; average prompts 23, week prompts 2, Zigzag pattern uses 41, with no page errors; live full loop 20/20 and page open with zero overflow.
- Live seventh pack: 60 sessions scanned; sequence prompts 21, month-name prompts 2, Plaid pattern uses 43, with no page errors; live full loop 20/20 and page open with zero overflow.
- Live eighth pack: 60 sessions scanned; order prompts 21, weekday-forward prompts 124, Spiral pattern uses 32, with no page errors; live full loop 20/20 and page open with zero overflow.
- Live review check: 19/20 with exactly one review item showing "Your answer" and "Correct", zero overflow.
- Live page review: 19/20 with one collapsible `Review missed (1)` item containing Your answer/Correct, zero overflow.
- Device: not device-tested yet; Playwright iPhone 13 viewport 390×844 and 1440×900 desktop viewport.

## Known bugs

- No known full-loop defects. Local mobile and desktop full loops and the live mobile full loop pass 20/20 with full station titles and no overflow; live wrong-answer review shows one item at 19/20 on results and in the opened page.
- Progress saved before the review change has no review history; results show the empty review and pages show no review section rather than a past review.
- No device-tested defects. Playwright is Chromium at phone and desktop viewports; no WebKit/visual snapshots.

## Next step

- Continue with a ninth station pack or an accessibility/usability follow-up; after that slice, re-open `Ready for playtest` with the new PR and live evidence.

## Ready gate

- [x] live URL loads
- [x] tests pass in CI
- [x] full loop playable start to finish

When all three are ticked: open **one** issue titled `Ready for playtest` with label `ready-for-playtest`.
Close it the moment work resumes.
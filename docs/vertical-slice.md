# The Daily Almanac — Vertical Slice Brief

## One-line thesis

A three-minute, paper-and-pencil-feeling daily check-in for adults who want a calm mental pause without a subscription, a feed, or a live-ops calendar.

## Why this concept

The brain-training market is dominated by subscription-first apps and game-y distractions. The underserved need is not another puzzle to clear; it is a small, repeatable ritual with large type, a clear end, and a record on a calendar. A daily stamp gives the ritual a concrete reward without punishing the user with aggressive streak mechanics.

The selected concept is deliberately narrow: one check-in per day, four stations, 20 questions, about three minutes. That keeps the build surface small enough to polish and test, while leaving room to add station packs or an archive later.

## Target user

- Roughly 40–75, comfortable with a phone but put off by small text, aggressive timers, and subscription prompts.
- Wants a few minutes of light cognitive exercise and a sense of completion.
- Likes paper-and-pencil aesthetics: paper, ink, stamps, calendars, a calm color palette.
- May play in portrait; the app is built phone-first in portrait with a usable landscape fallback.

## Core loop

1. Open the app. Today's date and current streak are visible.
2. Begin the daily check-in: four stations, five questions each.
3. Answer multiple-choice questions with immediate feedback. The session auto-saves.
4. Finish to receive a stamp, accuracy/time summary, per-station breakdown, a missed-question review (your answer vs correct, or empty when perfect), and a short encouraging note.
5. Open Stats for a local record: streak, days stamped, accuracy, average time, a 14-day chart, per-station totals, and a this-week summary.
6. Share the result as text when it is worth sharing. The calendar keeps the history.

The ritual is voluntary. There is no hard fail state, no energy system, no ad interstitial, and no push notification in this slice.

## Content and difficulty

- **Quick Math:** mixed addition, subtraction, multiplication, division, and missing-value forms (`? + 38 = 61`, `55 − ? = 21`). Small integers and clean division answers; four unique choices.
- **Color & Word:** a color name written in a different ink color. The user taps the ink color among four labeled swatches. The word and ink are always different. Pattern mode is the default: the word is filled with stripes, dots, crosshatch, or checker ink, and the user taps the matching pattern swatch. Color mode remains available.
- **Clock Work:** analog clock reading plus elapsed-time text prompts (“What time will it be 25 minutes after 4:20?”). The user picks the matching digital time among four choices.
- **Calendar:** three formats — “What day of the week was [date]?”, “Which of these dates falls on a [weekday]?”, and “What date is N days after [date]?” The date-choice and arithmetic formats guarantee exactly one correct option.

A given local date produces a deterministic 20-question set. This makes resume reliable and lets the same date be reproduced for testing. Questions are not personalized in this slice.

## Session and state model

```text
Session (in progress):
  date, questions[20], index (next question), answers[]
  Each answer: choiceIndex, correct, ms

Progress (persistent):
  days[YYYY-MM-DD] = summary
  lastCompletedDate, longestStreak
  settings, onboarded, almanacUnlocked
```

A summary includes total/correct/accuracy, elapsed time, and per-station counts/time. The streak is computed by walking backward through stamped days, so a missed day naturally breaks the run without storing a separate mutable streak counter.

Sessions are stored separately from completed history. Completing a day writes the summary, updates the streak, clears the session, and moves the user to results. Reloading mid-session restores the current question; leaving a session clears it after confirmation.

## Visual and interaction design

- Warm paper background, ink text, deep-green accent, gold details.
- A four-station color system: Math (green), Color & Word (coral), Clock Work (ochre), and Calendar (blue). Icon tiles, home ritual dots, result stats/bars, and the almanac page rails share the same colors.
- Serif display headings, clean sans body and answer labels.
- A single paper sheet centered on a soft desk-like background, with a ritual strip and numbered station rows on the home card.
- Tactile cards, a wax-seal ring on the result stamp, and a ruled almanac page with a red margin rule and a colored rail per station.
- Large, generous answer buttons; 2x2 for numeric/color options, single-column for longer date options.
- Stamp, card, and calendar motifs rather than game icons, particles, or pop-ups.
- Immediate feedback with both color and an icon/text label, not color alone.
- Explicit Continue after feedback so the user controls pace; no timed pressure.
- Reduced-motion support and an extra-large text setting; pages open at the top of the sheet.

The visual direction is intentionally quiet: no sound by default, no confetti, no streak-shaming copy. The stamp on completion is the main reward moment.

## Monetization

Planned:

- Free one check-in per day.
- One-time Almanac+ unlock: full archive, extra station packs, printable almanac pages.
- No subscription required for the core daily ritual.
- No ads in the core experience; if ads are added later, keep them out of the check-in itself.

The prototype includes an **Almanac+ store preview**: benefits, a one-time price, restore state, and a clearly labeled demo unlock that sets a local-only flag. No real payment or receipt validation is wired yet. A real launch needs a store/payment provider, server-side entitlement verification, restore-purchase handling, and clear terms.

## Accessibility and inclusion

- Semantic buttons and headings; visible focus states; large touch targets.
- `aria-live` feedback for correct/incorrect; the clock SVG exposes the time for screen readers.
- Text-size setting and reduced-motion support.
- High-contrast ink/paper palette.
- Stroop defaults to pattern ink (stripes, dots, crosshatch, checker) with pattern-labelled options; Color mode remains available. A full screen-reader walkthrough is still worth completing.
- No audio by default; sound is opt-in.

## Risks and mitigations

- **Low willingness to pay for brain games.** Mitigate with a strong free daily ritual and a one-time unlock for archive/extras rather than a subscription.
- **Streak pressure.** Mitigate with gentle copy, a missed day that still preserves history, and no punitive messaging.
- **Content freshness.** The generated set is deterministic but varied by date; station packs can add variety later without changing the core loop.
- **Accessibility of Stroop.** Addressed for color discrimination with the default pattern mode; complete a screen-reader and low-vision walkthrough before broad launch.
- **Privacy/analytics.** Privacy policy added for the local-only prototype; decide whether to add analytics and, if so, add consent and update the policy before any tracking or ad network.
- **App-store distribution.** A PWA is the fastest path; native wrappers add store requirements without changing the core app.

## Verification performed

- `node --test`: 17 engine tests and 8 storage tests, including math answer correctness for normal, missing-value, three-add, and multiply-ten forms, forward/backward elapsed-clock and date-arithmetic answers, unique options, deterministic dates, calendar single-answer guarantees, pattern Stroop single-correct options, session persistence, `almanacUnlocked` preservation, deterministic almanac-page data, and reset.
- Browser flows: onboarding → 20 questions → results; stats after a stamp with streak/longest-run correction; share text via clipboard fallback; reload resume mid-session; leave/confirm-clear; reset; calendar day details and future/closed states; settings persistence; offline reload through the service worker; mobile 390×844, landscape 844×390, desktop 1280×800; default and extra-large text.
- Almanac+ store preview: store modal shows benefits/price; Demo unlock persists and changes the settings card to Unlocked; Restore purchases shows the local/locked state; mobile has no horizontal overflow.
- Almanac page: results and calendar “View page” open a paper sheet with date, score, four station rows, note, stamp, pace/time, Print page, and Back; back returns to the previous view; no horizontal overflow at phone width.
- Almanac pages shelf: home Pages link appears once pages exist; cards are newest-first, show date/score/note, open the page, and back returns home; no horizontal overflow at phone width.
- Station packs: pack 1 adds three-add and multiply-ten math plus forward/backward elapsed clock and date arithmetic; pack 2 adds percent and rounding math, clock hours, and calendar month-length prompts; pack 3 adds fraction-of math, minute-span clock arithmetic, and calendar day-span arithmetic; pack 4 adds ratio/recipe math, time-unit clock prompts, and calendar day-of-year prompts; pack 5 adds money math, leap-day calendar prompts, and a fifth Wave Stroop pattern; pack 6 adds average-of-three math, N-weeks-after calendar prompts, and a sixth Zigzag Stroop pattern; pack 7 adds sequence math, next/previous month calendar prompts, and a seventh Plaid Stroop pattern; pack 8 adds order-of-operations math, weekday-forward calendar prompts, and an eighth Spiral Stroop pattern. 35/35 unit + 11/11 Playwright pass; the e2e suite checks the new families in the browser bundle, runs mobile and desktop full 20-question loops, checks modal focus trapping/labels/focus return and keyboard answer/continue/next-question focus, and uploads six ready screenshots (home, results, and page at phone and desktop sizes).
- Share card: results can open a modal with a generated 1080×1350 PNG, download it, and close back to results; the card includes the date, score, per-station bars, note, pace, and a checked-in stamp.
- Visual pass: four-station color system, home ritual strip, numbered station rows, tactile review cards, wax-seal stamp ring, ruled almanac page with margin rule and colored station rails, short rise/press motion, reduced-motion support, and scroll-to-top when opening a page. Six non-blank screenshots were produced locally for phone and desktop home/results/page states.
- Playwright suite: 11 tests — fresh onboarding, two-day pages shelf newest-first/open/back, generated new station families, seeded results with four stations and page entry, modal focus trapping/labels/focus return, keyboard answer/continue/next-question focus, mobile full 20-question loop, desktop full loop at 1440×900, ready screenshots, results review, and share-card generation/download; CI runs a separate e2e job and uploads six ready screenshots.
- Privacy page: Settings → About opens `privacy.html`; the page loads its local content and returns to the app; `sw.js` precaches `privacy.html` under cache v8.
- Layout checks found no horizontal overflow on stats or results at phone width, and no clipped prompt boxes across stations and results.

## Next steps, in order

1. Complete a screen-reader and low-vision walkthrough of the Pattern Stroop prompt and options.
2. Decide whether to add analytics; if so, add consent and update the privacy policy before any tracking.
3. Add a real store/payment provider, receipt validation, and server-side entitlement checks for Almanac+; test in a sandbox store.
4. Add a fifth station pack and broaden the first pack's item mix; keep the daily set near three minutes.
5. Add optional cloud sync/export if the user wants cross-device history.
6. Run a small usability test with the target age range, focusing on time-to-completion, perceived difficulty, and whether the stamp feels rewarding without pressure.
7. Iterate on the almanac page motif and print/share flow after the usability test.
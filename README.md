# The Daily Almanac

A calm, three-minute daily brain check-in built as a small PWA: four stations, 20 quick questions, one stamp for today. It is a vertical slice of the paper-and-pencil almanac concept — no accounts, no subscription nags, and no live-ops content treadmill.

The visual system keeps the paper-and-ink mood but makes the four stations legible at a glance: Math, Color & Word, Clock Work, and Calendar each get a color and a tinted icon tile; the home ritual strip previews the day; result stats and bars use the same station colors; review items sit on tactile cards; the stamp gains a wax-seal ring; and the almanac page gets a ruled margin, a red margin rule, and a colored rail for each station. Motion is limited to a short card rise and button press, and reduced-motion settings turn it off.

Live on GitHub Pages: https://happydestiny79.github.io/daily-almanac/

## Run it

Any static file server works. From this directory:

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080/`.

The app is plain HTML, CSS, and JavaScript. There is no build step and no third-party runtime dependency.

To test the service worker and offline mode, use `http://` or `https://` (not `file://`).

## Test it

```bash
node --test test/engine.test.js
node --test test/storage.test.js
# or all unit tests:
node --test test/*.test.js
# Playwright smoke (after installing the browser once):
npx playwright install chromium
npm run test:e2e
```

The engine tests cover deterministic daily generation, date boundaries, correct answers for every math/stroop/clock/calendar item (including missing-value math, elapsed clock prompts, and date arithmetic), single-correct-option guarantees, pattern Stroop, and per-station result labels. There are 35 unit tests in total (27 engine + 8 storage). The Playwright suite covers fresh onboarding, a two-day pages shelf (newest-first, page open/back), generated new station families, a seeded results screen with four station rows and a page entry, modal focus trapping/labels/focus return, keyboard focus moving from answer to continue and back to the next question, a full 20-question loop that answers every question, reaches results, and opens the day's page, a desktop full loop at 1440×900, a share-card modal with a generated 1080×1350 PNG and download, and six ready screenshots (home, results, and page at phone and desktop sizes) that CI uploads. The full loops are the end-to-end regression; the other checks stay targeted.

The prototype was also driven in a real browser at phone and desktop sizes: full 20-question runs, resume after reload, calendar stamps, settings persistence, offline reload, landscape/portrait layouts, and extra-large text.

## What is in the vertical slice

- **Four stations, 20 questions per day:** Quick Math, Color & Word (Stroop), Clock Work, and Calendar.
- **One deterministic check-in per local date:** the same date always produces the same 20 questions, so a reload can resume exactly.
- **Auto-saving session:** partial progress survives a reload; leaving a session clears it with confirmation.
- **Streak and calendar:** completed dates are stamped; the calendar shows past, today, future, and closed days.
- **Results:** accuracy, elapsed time, per-station breakdown, a stamp, and an encouraging note, plus a missed-question review showing your answer and the correct answer (or an empty review when perfect). After a check-in, **View page** opens a designed almanac page with the same summary, a printed-page layout, and a back action; past pages are available from the calendar.
- **Almanac pages shelf:** once you have stamped days, a Pages link collects them in one place, newest first. Open any page to read or print it; pages with missed answers include a collapsible Review missed list.
- **Stats:** a local record of day streak, days stamped, accuracy, average time, a 14-day chart, per-station totals, and a this-week summary.
- **Share result:** a concise text summary using the device share sheet when available, with a clipboard fallback, plus a downloadable 1080×1350 share card with the date, score, per-station bars, note, and a checked-in stamp.
- **Station packs:** pack 1 adds missing-value, three-add, and multiply-ten math plus forward/backward elapsed clock and date arithmetic. Pack 2 adds percent and rounding math, clock hours, and calendar month-length prompts. Pack 3 adds fraction-of math, minute-span clock arithmetic, and calendar day-span arithmetic. Pack 4 adds ratio/recipe math, time-unit clock prompts (seconds/minutes), and calendar day-of-year prompts. Pack 5 adds money math (cents addition), leap-day calendar prompts, and a fifth Wave Stroop pattern. Pack 6 adds average-of-three math, N-weeks-after calendar prompts, and a sixth Zigzag Stroop pattern. Pack 7 adds sequence/pattern math, next-or-previous month calendar prompts, and a seventh Plaid Stroop pattern. Pack 8 adds order-of-operations math, weekday-forward calendar prompts, and an eighth Spiral Stroop pattern. These keep the 20 questions from repeating the same formats.
- Accessible Stroop: the default Pattern mode shows the word filled with stripes, dots, crosshatch, checker, wave, zigzag, plaid, or spiral ink, with pattern-labelled options. A Color mode remains available in settings.
- **Settings:** large/extra-large text, sound, reduced motion, data reset, and an Almanac+ store preview with a clearly labeled local demo unlock.
- **PWA:** manifest, icons, and a service worker for offline use after the first visit.
- **Accessibility basics:** semantic buttons, large tap targets, keyboard-focusable controls, `aria-live` feedback, reduced-motion support, and a text-size setting. Stroop defaults to pattern ink with pattern-labelled options; Color mode remains available.
- **Privacy:** progress, settings, and sessions stay in browser local storage. There is no account, server upload, analytics, or advertising in the prototype. Settings → About links to a plain-language privacy policy.

## Monetization status

The intended model is a free daily check-in plus a one-time **Almanac+** unlock (full archive, extra station packs, printable pages). Settings now includes an **Almanac+ store preview**: benefits, a one-time price, restore state, and a clearly labeled **Demo unlock** that sets a local-only flag. No real payment or receipt validation is wired yet. A real launch needs a payment/store provider, server-side entitlement verification, restore-purchase handling, and clear terms.

## Privacy

The app stores progress, settings, and any in-progress session in browser local storage on the device. There is no account, server upload, analytics, or advertising in the prototype. Open **Settings → About → Privacy policy** for the current plain-language policy. Reset all progress removes the local data on that device. If accounts, cloud sync, payments, or tracking are added later, this policy and the consent flow will need to be updated.

## Project layout

```text
index.html                 app shell
privacy.html               plain-language privacy policy
styles.css                 paper/ink visual design and responsive layout
js/engine.js               deterministic puzzle generation, dates, summaries
js/storage.js              localStorage data/session with memory fallback
js/app.js                   routing, session flow, settings, calendar, modal/toast
manifest.webmanifest        PWA manifest
sw.js                       offline cache
assets/icons/               app icon, PNGs, and SVG source
test/                       node:test engine and storage suites
docs/vertical-slice.md      scope, design decisions, and next steps
```

## Deploy

This is a static site and can be hosted on Cloudflare Pages, GitHub Pages, or any static host. Publish the repository root. Set the production domain, enable HTTPS, and keep the service worker scope at the site root. For app-store distribution later, a Capacitor/Progressive Web App wrapper can be added without changing the app logic.

## Notes and limitations

- The daily key is the device's local date; a user who changes device dates can change their check-in day.
- There is no cloud sync or account, so progress is per browser/device.
- Stroop defaults to pattern ink so color is not the only cue. Color mode remains available for users who prefer the original task; a full screen-reader walkthrough is still worth completing.
- There is no analytics or ad tracking. The privacy page describes the local-only prototype; if you add tracking, cloud sync, accounts, or payments, add consent and update the policy first.
- The engine is intentionally small. More stations, larger question pools, and difficulty curves are straightforward additions, but should be balanced against the calm, short ritual.

No external fonts, images, or libraries are used at runtime; the visual design is CSS and inline SVG, and the icon is a local SVG/PNG set.
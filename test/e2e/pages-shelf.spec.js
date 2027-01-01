const { test, expect } = require('@playwright/test');

function dateKey(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function round(id, title, short, correct) {
  return { id, title, short, total: 5, correct, ms: 1000 };
}

function summary(date, correct) {
  return {
    date,
    total: 20,
    correct,
    accuracy: correct / 20,
    elapsedMs: 120000,
    byRound: [
      round('math', 'Quick Math', 'Math', correct > 15 ? 5 : 2),
      round('stroop', 'Color & Word', 'Word', correct > 15 ? 5 : 1),
      round('clock', 'Clock Work', 'Clock', correct > 15 ? 4 : 1),
      round('calendar', 'Calendar', 'Calendar', correct > 15 ? 4 : 1),
    ],
  };
}

async function seedDays(page, days) {
  await page.evaluate((days) => {
    const data = AlmanacStorage.loadData();
    data.onboarded = true;
    data.progress.days = days;
    AlmanacStorage.saveData(data);
  }, days);
}

test('fresh onboarding reaches home without a pages shelf', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Browse the almanac/i })).toBeVisible();
  await page.getByRole('button', { name: /Browse the almanac/i }).click();
  await expect(page.locator('[data-action="begin"]')).toBeVisible();
  await expect(page.locator('[data-action="open-pages"]')).toHaveCount(0);
});

test('pages shelf lists newest-first, opens a page, and returns without overflow', async ({ page }) => {
  await page.goto('/');
  const newer = dateKey(-1);
  const older = dateKey(-2);
  await seedDays(page, {
    [older]: summary(older, 18),
    [newer]: summary(newer, 14),
  });
  await page.reload();

  await expect(page.locator('[data-action="open-pages"]')).toBeVisible();
  await page.locator('[data-action="open-pages"]').click();
  await expect(page.locator('.page-card')).toHaveCount(2);

  const longDate = (key) => new Date(`${key}T12:00:00`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const dates = await page.locator('.page-card-date').allTextContents();
  expect(dates[0]).toContain(longDate(newer));
  expect(dates[1]).toContain(longDate(older));

  await page.locator('.page-card').first().click();
  await expect(page.locator('.almanac-sheet')).toBeVisible();
  await expect(page.locator('.page-station')).toHaveCount(4);
  await page.locator('[data-action="almanac-back"]').click();
  await expect(page.locator('.page-card')).toHaveCount(2);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('generated session includes the new station families', async ({ page }) => {
  await page.goto('/');
  const families = await page.evaluate(() => {
    const math = [];
    const clock = [];
    const calendar = [];
    const stroopPatterns = new Set();
    for (let i = 0; i < 40; i++) {
      const date = new Date(Date.UTC(2026, 11, 27) + i * 86400000).toISOString().slice(0, 10);
      const session = AlmanacEngine.generateSession(date, 'pattern');
      session.questions.forEach((q) => {
        if (q.type === 'math') math.push(q.prompt);
        if (q.type === 'clock') clock.push(q.prompt);
        if (q.type === 'calendar') calendar.push(q.prompt);
        if (q.type === 'stroop') stroopPatterns.add(q.prompt.pattern);
      });
    }
    return { math, clock, calendar, stroopPatterns: Array.from(stroopPatterns) };
  });
  expect(families.math.some((p) => /^\d+ \+ \d+ \+ \d+ = \?$/.test(p))).toBe(true);
  expect(families.math.some((p) => /^\d+ × 10 = \?$/.test(p))).toBe(true);
  expect(families.math.some((p) => /^What is (10|20|25|50)% of \d+\?$/.test(p))).toBe(true);
  expect(families.math.some((p) => /^What is \d+ rounded to the nearest (10|100)\?$/.test(p))).toBe(true);
  expect(families.math.some((p) => /^What is \d+\/\d+ of \d+\?$/.test(p))).toBe(true);
  expect(families.math.some((p) => /^A recipe uses \d+ cups for \d+ servings\. How many cups for \d+ servings\?$/.test(p))).toBe(true);
  expect(families.math.some((p) => /^What is \d+ cents \+ \d+ cents\?$/.test(p))).toBe(true);
  expect(families.math.some((p) => /^What is the average of \d+, \d+, and \d+\?$/.test(p))).toBe(true);
  expect(families.math.some((p) => /^What comes next in \d+, \d+, \d+, \d+, \?$/.test(p))).toBe(true);
  expect(families.math.some((p) => /^\d+ \+ \d+ × \d+ = \?$/.test(p))).toBe(true);
  expect(families.clock.some((p) => /What time (?:was it|will it be) \d+ hours (?:before|after)/.test(p))).toBe(true);
  expect(families.clock.some((p) => /How many minutes are between/.test(p))).toBe(true);
  expect(families.clock.some((p) => /^How many (?:seconds|minutes) are in /.test(p))).toBe(true);
  expect(families.calendar.some((p) => /^How many days are in \w+ \d+\?$/.test(p))).toBe(true);
  expect(families.calendar.some((p) => /How many days are between/.test(p))).toBe(true);
  expect(families.calendar.some((p) => /^What date is day \d+ of \d+\?$/.test(p))).toBe(true);
  expect(families.calendar.some((p) => /^What date is the last day of February \d+\?$/.test(p))).toBe(true);
  expect(families.calendar.some((p) => /^What date is \d+ weeks after /.test(p))).toBe(true);
  expect(families.calendar.some((p) => /^Which month comes (before|after) \w+\?$/.test(p))).toBe(true);
  expect(families.calendar.some((p) => /^What day of the week is \d+ days after /.test(p))).toBe(true);
  expect(families.stroopPatterns.includes('wave')).toBe(true);
  expect(families.stroopPatterns.includes('zigzag')).toBe(true);
  expect(families.stroopPatterns.includes('plaid')).toBe(true);
  expect(families.stroopPatterns.includes('spiral')).toBe(true);
  expect(families.clock.some((p) => /What time was it .* minutes before/.test(p))).toBe(true);
  expect(families.calendar.some((p) => /What date was .* days before/.test(p))).toBe(true);
});

test('seeded results show score, four stations, and a page entry without a full run', async ({ page }) => {
  await page.goto('/');
  const today = dateKey(0);
  await seedDays(page, { [today]: summary(today, 16) });
  await page.reload();

  await expect(page.locator('[data-action="view-result"]')).toBeVisible();
  await page.locator('[data-action="view-result"]').click();
  await expect(page.locator('.page.results')).toBeVisible();
  await expect(page.locator('.stat-grid')).toContainText('16/20');
  await expect(page.locator('.breakdown-row')).toHaveCount(4);
  await expect(page.locator('[data-action="view-page"]')).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

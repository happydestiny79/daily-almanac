const { test, expect } = require('@playwright/test');
const fs = require('fs');

async function playToResults(page, missFirst) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  if (await page.locator('[data-action="begin-first"]').count()) {
    await page.locator('[data-action="explore-home"]').click();
  }
  await page.locator('[data-action="begin"]').click();
  for (let i = 0; i < 20; i++) {
    if (await page.locator('.transition').isVisible()) {
      await page.locator('[data-action="next-station"]').click();
    }
    const choice = await page.evaluate(({ shouldMiss }) => {
      const session = AlmanacStorage.loadSession();
      const question = session.questions[session.index];
      if (shouldMiss && session.index === 0) return (question.correctIndex + 1) % 4;
      return question.correctIndex;
    }, { shouldMiss: missFirst });
    await page.locator('.option').nth(choice).click();
    await page.locator('[data-action="continue-answer"]').click();
  }
  await page.waitForSelector('.page.results');
}

test('ready screenshots: phone and desktop home screens', async ({ page, browser }) => {
  test.setTimeout(90_000);
  fs.mkdirSync('test-results', { recursive: true });
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Browse the almanac/i })).toBeVisible();
  await page.locator('[data-action="explore-home"]').click();
  await expect(page.locator('.page.home')).toBeVisible();
  await expect(page.locator('.ritual-strip')).toBeVisible();
  await expect(page.locator('.station-item')).toHaveCount(4);
  await page.waitForTimeout(150);
  await page.screenshot({ path: 'test-results/ready-phone.png' });

  const phone = await page.evaluate(() => ({
    width: window.innerWidth,
    scroll: document.documentElement.scrollWidth,
    text: document.body.innerText,
  }));
  expect(phone.text.length).toBeGreaterThan(50);
  expect(phone.scroll).toBeLessThanOrEqual(phone.width + 1);
  expect(fs.statSync('test-results/ready-phone.png').size).toBeGreaterThan(1000);

  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await desktop.goto('/');
  await expect(desktop.getByRole('button', { name: /Browse the almanac/i })).toBeVisible();
  await desktop.locator('[data-action="explore-home"]').click();
  await expect(desktop.locator('.page.home')).toBeVisible();
  await expect(desktop.locator('.ritual-strip')).toBeVisible();
  await expect(desktop.locator('.station-item')).toHaveCount(4);
  await desktop.waitForTimeout(150);
  await desktop.screenshot({ path: 'test-results/ready-desktop.png' });

  const desktopInfo = await desktop.evaluate(() => ({
    width: window.innerWidth,
    scroll: document.documentElement.scrollWidth,
    text: document.body.innerText,
  }));
  expect(desktopInfo.text.length).toBeGreaterThan(50);
  expect(desktopInfo.scroll).toBeLessThanOrEqual(desktopInfo.width + 1);
  expect(fs.statSync('test-results/ready-desktop.png').size).toBeGreaterThan(1000);

  await playToResults(page, true);
  await expect(page.locator('.review-item')).toHaveCount(1);
  await page.screenshot({ path: 'test-results/ready-results-phone.png' });
  await page.locator('[data-action="view-page"]').click();
  await expect(page.locator('.almanac-sheet')).toBeVisible();
  await page.screenshot({ path: 'test-results/ready-page-phone.png' });
  expect(fs.statSync('test-results/ready-results-phone.png').size).toBeGreaterThan(1000);
  expect(fs.statSync('test-results/ready-page-phone.png').size).toBeGreaterThan(1000);

  const desktopResults = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await playToResults(desktopResults, true);
  await expect(desktopResults.locator('.review-item')).toHaveCount(1);
  await desktopResults.screenshot({ path: 'test-results/ready-results-desktop.png' });
  await desktopResults.locator('[data-action="view-page"]').click();
  await expect(desktopResults.locator('.almanac-sheet')).toBeVisible();
  await desktopResults.screenshot({ path: 'test-results/ready-page-desktop.png' });
  expect(fs.statSync('test-results/ready-results-desktop.png').size).toBeGreaterThan(1000);
  expect(fs.statSync('test-results/ready-page-desktop.png').size).toBeGreaterThan(1000);
  await desktopResults.close();

  await desktop.close();
});
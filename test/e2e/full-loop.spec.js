const { test, expect } = require('@playwright/test');

test('full loop: answer 20 questions, reach results, and open the page', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await page.getByRole('button', { name: /Browse the almanac/i }).click();
  await expect(page.locator('[data-action="begin"]')).toBeVisible();
  await page.locator('[data-action="begin"]').click();

  for (let i = 0; i < 20; i++) {
    if (await page.locator('.transition').isVisible()) {
      await page.locator('[data-action="next-station"]').click();
      await expect(page.locator('.option').first()).toBeVisible();
    }
    const correctIndex = await page.evaluate(() => {
      const session = AlmanacStorage.loadSession();
      if (!session || !session.questions[session.index]) throw new Error('session question missing');
      return session.questions[session.index].correctIndex;
    });
    await expect(page.locator('.option').first()).toBeVisible();
    await page.locator('.option').nth(correctIndex).click();
    await expect(page.locator('.feedback')).toBeVisible();
    await page.locator('[data-action="continue-answer"]').click();
  }

  await expect(page.locator('.page.results')).toBeVisible();
  await expect(page.locator('.stat-grid')).toContainText('20/20');
  await expect(page.locator('.breakdown-row')).toHaveCount(4);
  const labels = await page.locator('.breakdown-label > span:first-child').allTextContents();
  const stroopLabel = await page.evaluate(() => AlmanacStorage.loadData().settings.stroopMode === 'pattern' ? 'Pattern & Word' : 'Color & Word');
  expect(labels).toEqual(['Quick Math', stroopLabel, 'Clock Work', 'Calendar']);
  await expect(page.locator('.review-empty')).toBeVisible();
  await expect(page.locator('[data-action="view-page"]')).toBeVisible();

  const saved = await page.evaluate(() => AlmanacStorage.loadData().progress.days[AlmanacEngine.todayKey()]);
  expect(saved.total).toBe(20);
  expect(saved.correct).toBe(20);

  await page.locator('[data-action="view-page"]').click();
  await expect(page.locator('.almanac-sheet')).toBeVisible();
  const sheetBox = await page.locator('.almanac-sheet').boundingBox();
  expect(sheetBox.y).toBeLessThanOrEqual(120);
  await expect(page.locator('.page-station')).toHaveCount(4);
  await page.locator('[data-action="almanac-back"]').click();
  await expect(page.locator('.page.results')).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
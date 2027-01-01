const { test, expect } = require('@playwright/test');

test('results can generate and download a share card', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await page.getByRole('button', { name: /Browse the almanac/i }).click();
  await page.locator('[data-action="begin"]').click();

  for (let i = 0; i < 20; i++) {
    if (await page.locator('.transition').isVisible()) {
      await page.locator('[data-action="next-station"]').click();
      await expect(page.locator('.option').first()).toBeVisible();
    }
    const choiceIndex = await page.evaluate((index) => {
      const session = AlmanacStorage.loadSession();
      const question = session.questions[session.index];
      return index === 0 ? (question.correctIndex + 1) % 4 : question.correctIndex;
    }, i);
    await page.locator('.option').nth(choiceIndex).click();
    await page.locator('[data-action="continue-answer"]').click();
  }

  await expect(page.locator('.page.results')).toBeVisible();
  await page.locator('[data-action="share-card"]').click();
  await expect(page.locator('.modal')).toBeVisible();
  await expect(page.locator('#share-card-image')).toBeVisible();
  const image = page.locator('#share-card-image');
  expect((await image.getAttribute('src')).startsWith('data:image/png')).toBeTruthy();
  const dimensions = await image.evaluate((img) => ({ width: img.naturalWidth, height: img.naturalHeight }));
  expect(dimensions.width).toBeGreaterThan(500);
  expect(dimensions.height).toBeGreaterThan(500);

  const downloadPromise = page.waitForEvent('download');
  await page.locator('[data-action="download-share-card"]').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^daily-almanac-.*\.png$/);

  await page.locator('[data-action="close-modal"]').click();
  await expect(page.locator('.page.results')).toBeVisible();
});
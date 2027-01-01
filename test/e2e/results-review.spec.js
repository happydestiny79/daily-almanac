const { test, expect } = require('@playwright/test');

test('results review shows one missed question with the correct answer', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await page.getByRole('button', { name: /Browse the almanac/i }).click();
  await page.locator('[data-action="begin"]').click();

  for (let i = 0; i < 20; i++) {
    if (await page.locator('.transition').isVisible()) {
      await page.locator('[data-action="next-station"]').click();
      await expect(page.locator('.option').first()).toBeVisible();
    }
    const choiceIndex = await page.evaluate(() => {
      const session = AlmanacStorage.loadSession();
      const question = session.questions[session.index];
      return session.index === 0 ? (question.correctIndex + 1) % 4 : question.correctIndex;
    });
    await page.locator('.option').nth(choiceIndex).click();
    await page.locator('[data-action="continue-answer"]').click();
  }

  await expect(page.locator('.page.results')).toBeVisible();
  await expect(page.locator('.review-item')).toHaveCount(1);
  await expect(page.locator('.review-empty')).toHaveCount(0);
  const reviewText = await page.locator('.review-item').innerText();
  expect(reviewText).toContain('Your answer:');
  expect(reviewText).toContain('Correct:');

  await page.locator('[data-action="view-page"]').click();
  await expect(page.locator('.almanac-sheet')).toBeVisible();
  await expect(page.locator('.page-review')).toHaveCount(1);
  await expect(page.locator('.page-review')).toContainText('Review missed (1)');
});
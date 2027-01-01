const { test, expect } = require('@playwright/test');

test('keyboard focus moves from answer to continue and back to the next question', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: /Begin today/i }).click();
  await expect(page.locator('.option').first()).toBeVisible();

  await page.locator('.option').first().focus();
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-action="continue-answer"]')).toBeFocused();
    await page.keyboard.press('Enter');
    if (i < 4) await expect(page.locator('.option').first()).toBeFocused();
  }
  await expect(page.locator('[data-action="next-station"]')).toBeFocused();
});
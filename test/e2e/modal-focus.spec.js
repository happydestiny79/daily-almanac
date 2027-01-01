const { test, expect } = require('@playwright/test');

test('modal traps focus, labels itself, and returns focus on Escape', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: /Browse the almanac/i }).click();

  const opener = page.getByRole('button', { name: /How it works/i });
  await opener.click();
  const dialog = page.locator('.modal');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('aria-modal', 'true');

  const titleId = await dialog.getAttribute('aria-labelledby');
  expect(titleId).toBeTruthy();
  await expect(dialog.locator('#' + titleId)).toHaveText('How it works');

  const gotIt = dialog.getByRole('button', { name: 'Got it' });
  await expect(gotIt).toBeFocused();

  await page.keyboard.press('Shift+Tab');
  await expect(gotIt).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(gotIt).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page.locator('.modal')).toHaveCount(0);
  await expect(opener).toBeFocused();
});
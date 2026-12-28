const { test, expect } = require('@playwright/test');
const fs = require('fs');

test('ready screenshots: phone and desktop home screens', async ({ page, browser }) => {
  fs.mkdirSync('test-results', { recursive: true });
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Browse the almanac/i })).toBeVisible();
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
  await desktop.close();
});
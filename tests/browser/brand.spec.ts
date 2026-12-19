import { test, expect } from '@playwright/test';
test('categories are listed and product specifications are shown', async ({ page }) => {
  await page.goto('/categories/');
  for (const name of [/Plant Growth Regulators/, /Soil Conditioners/, /Micronutrient Fertilizers/, /Secondary & Mineral Fertilizers/])
    await expect(page.getByRole('heading', { name })).toBeVisible();
  await page.goto('/products/profarty-grow/');
  await expect(page.getByRole('heading', { name: 'Product information', exact: true })).toBeVisible();
});
test('contact accepts an inquiry without optional email or subject', async ({ page }) => {
  await page.context().route(/^https:\/\/wa\.me\//, (route) => route.fulfill({ body: 'WhatsApp' }));
  await page.goto('/contact/');
  await page.getByLabel('Your name').fill('Test Person');
  await page.getByLabel('Phone number').fill('+8801700000000');
  await page.getByLabel('Your message').fill('Please help me with a product inquiry.');
  const popup = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Send inquiry' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Your message was saved' })).toBeVisible();
  // Saved first, then handed off to WhatsApp with the message filled in.
  const whatsapp = await popup;
  await whatsapp.waitForLoadState();
  expect(whatsapp.url()).toMatch(/^https:\/\/wa\.me\/\d+\?text=.*Test%20Person/);
  await expect(page.getByRole('link', { name: 'Send on WhatsApp' })).toHaveAttribute('href', whatsapp.url());
});
test('global WhatsApp control exposes the configured business handoff on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/products/');
  const action = page.locator('.floating-whatsapp');
  await expect(action).toBeVisible();
  const box = await action.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  await expect(action).toHaveAttribute('href', /wa\.me/);
});

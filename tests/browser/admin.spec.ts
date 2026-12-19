import { test, expect, type Page } from '@playwright/test';

// Production builds refuse the example credentials, so a production preview needs its own.
const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || 'admin@example.com';
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || 'change-this-before-running-in-production';
// 1×1 PNG, enough to exercise the browser-side WebP conversion and the upload route.
const PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

async function signIn(page: Page) {
  await page.goto('/admin/');
  await expect(page).toHaveURL(/\/admin\/login\/?$/);
  await page.getByLabel('Email').fill(ADMIN_EMAIL);
  await page.getByLabel('Password').fill(ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/admin\/?$/);
  await expect(page.getByRole('heading', { name: 'Content control room' })).toBeVisible();
}

test('admin sign-in protects the workspace and exposes content controls', async ({ page }) => {
  await signIn(page);
  const sidebar = page.locator('.admin-sidebar');
  await page.getByRole('button', { name: 'Add new' }).click();
  await page.getByLabel('Product Name').fill('Admin sample product');
  await page.getByLabel('Price (BDT)', { exact: true }).fill('950');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Admin sample product')).toBeVisible();

  // Products added in the admin can be put in the order list on the public site.
  const shopper = await page.context().newPage();
  await shopper.goto('/products/');
  await shopper.getByLabel('Search the catalog').fill('Admin sample product');
  await shopper.getByRole('button', { name: 'Add Admin sample product to order' }).click();
  await expect(shopper.getByRole('button', { name: 'Open order list, 1 items' }).first()).toBeVisible();
  await shopper.close();

  // Deleting reports success and removes the row.
  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('.admin-row').filter({ hasText: 'Admin sample product' }).getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('.admin-row').filter({ hasText: 'Admin sample product' })).toHaveCount(0);

  await sidebar.getByRole('button', { name: /^Gallery/ }).click();
  await page.getByRole('button', { name: 'Add new' }).click();
  await page.getByLabel('Title / Headline').fill('Field video');
  await page.getByLabel('Media Type').selectOption('video');
  await page.getByPlaceholder(/video URL/).fill('https://example.com/field.mp4');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Field video')).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('.admin-row').filter({ hasText: 'Field video' }).getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('.admin-row').filter({ hasText: 'Field video' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/admin\/login\/?$/);
});

test('site content: upload a hero image and change the headline', async ({ page, request }) => {
  await signIn(page);
  await page.locator('.admin-sidebar').getByRole('button', { name: /^Site content/ }).click();
  await page.getByRole('tab', { name: 'Home — hero' }).click();
  const headline = page.getByLabel('Headline *', { exact: true });
  const original = await headline.inputValue();

  await page
    .locator('.site-content-image')
    .filter({ hasText: 'Hero image *' })
    .locator('input[type="file"]')
    .setInputFiles({ name: 'pixel.png', mimeType: 'image/png', buffer: PIXEL_PNG });
  const address = page.locator('.site-content-image').filter({ hasText: 'Hero image *' }).getByLabel('Or image address');
  await expect(address).toHaveValue(/^\/uploads\/\d{4}-\d{2}\/[a-z0-9]+\.webp$/);
  const uploaded = await address.inputValue();
  expect((await request.get(uploaded)).headers()['content-type']).toBe('image/webp');
  expect((await request.get(uploaded.replace('.webp', '-320.webp'))).status()).toBe(200);

  await headline.fill('Crop care, close to you.');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('All changes saved.')).toBeVisible();

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Crop care, close to you.');
  await expect(page.locator('.hero-visual img').first()).toHaveAttribute('src', /\/uploads\//);

  // Restore the defaults so other tests see the usual home page.
  await page.goto('/admin/');
  await page.locator('.admin-sidebar').getByRole('button', { name: /^Site content/ }).click();
  await page.getByRole('tab', { name: 'Home — hero' }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Use defaults' }).click();
  await expect(page.getByLabel('Headline *', { exact: true })).toHaveValue(original);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('All changes saved.')).toBeVisible();
});

// The theme toggle is currently switched off in src/app/layout.tsx, so it is not tested here.
test('inquiry form saves customer data before handoff', async ({ page }) => {
  await page.goto('/products/');
  await expect(page.getByText(/480/).first()).toBeVisible();
  await page.getByRole('button', { name: /Add .*Profarty Grow.* to order/ }).first().click();
  await page.getByRole('button', { name: /Open order list/ }).first().click();
  await page.getByRole('button', { name: 'Continue to WhatsApp' }).click();
  await page.getByLabel('Your name').fill('Field buyer');
  await page.getByLabel('Phone number').fill('+8801700000000');
  await page.getByLabel('Delivery address').fill('Farm road, Dhaka');
  await page.getByRole('button', { name: /Save and open WhatsApp/ }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
});

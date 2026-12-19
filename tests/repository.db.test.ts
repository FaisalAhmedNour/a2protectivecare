/*
 * Repository tests against a real MySQL server. They create and drop their own temporary database.
 * Point TEST_DATABASE_URL at a disposable server (never production), for example:
 *   TEST_DATABASE_URL=mysql://root@127.0.0.1:3407 npm test
 * Without it, these tests are skipped.
 */
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { DEFAULT_SITE_CONTENT } from '../src/lib/site-content';

const BASE = process.env.TEST_DATABASE_URL?.replace(/\/+$/, '');
const skip = BASE ? false : 'set TEST_DATABASE_URL to a disposable MySQL server to run';
const dbName = `a2_test_${randomBytes(4).toString('hex')}`;

let admin: mysql.Connection;
let repo: typeof import('../src/server/repository');
let db: typeof import('../src/server/db');

before(async () => {
  if (!BASE) return;
  admin = await mysql.createConnection({ uri: BASE, multipleStatements: true });
  await admin.query(`CREATE DATABASE ${dbName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await admin.query(`USE ${dbName}`);
  // Strict mode, as on current MySQL/cPanel servers.
  await admin.query("SET SESSION sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION'");
  await admin.query(readFileSync(path.join(process.cwd(), 'database', 'schema.sql'), 'utf8'));
  process.env.DATABASE_URL = `${BASE}/${dbName}`;
  db = await import('../src/server/db');
  repo = await import('../src/server/repository');
});

after(async () => {
  if (!BASE) return;
  await (db?.getPool() as unknown as { end(): Promise<void> } | null)?.end();
  await admin.query(`DROP DATABASE IF EXISTS ${dbName}`);
  await admin.end();
});

const category = (name: string, extra: Record<string, unknown> = {}) =>
  repo.saveResource('categories', { name, description: '', image: '/images/medicine.webp', ...extra });
const product = (name: string, categoryId: string, extra: Record<string, unknown> = {}) =>
  repo.saveResource('products', { name, categoryId, images: ['/images/hero.webp'], ...extra }) as Promise<{ id: string; slug: string }>;

test('a returning customer keeps one profile and every inquiry is saved', { skip }, async () => {
  const first = await repo.upsertCustomer({ name: 'রহিম', phone: '+880 1711-223344', address: 'Bogura Sadar, Bogura' });
  const second = await repo.upsertCustomer({ name: 'রহিম উদ্দিন', phone: '+8801711223344', address: 'Sherpur, Bogura' });
  assert.equal(second.id, first.id);
  const item = { productId: 'p', name: 'Test', quantity: 1 };
  await repo.createInquiry({ customer: first, items: [item], whatsappMessage: 'first' });
  await repo.createInquiry({ customer: second, items: [item], whatsappMessage: 'second' });

  const snapshot = await repo.getAdminSnapshot();
  const customer = snapshot.customers.find((c) => c.id === first.id);
  assert.equal(customer?.name, 'রহিম উদ্দিন');
  assert.equal(customer?.address, 'Sherpur, Bogura');
  assert.equal(snapshot.inquiries.filter((i) => i.customerId === first.id).length, 2);
  assert.equal(customer?.inquiryCount, 2);
});

test('Bangla-only names never overwrite each other', { skip }, async () => {
  const fertiliser = (await category('সার')) as { id: string; slug: string };
  const pesticide = (await category('বালাইনাশক')) as { id: string; slug: string };
  assert.notEqual(fertiliser.slug, pesticide.slug);

  const a = await product('প্রোফার্টি গ্রো', fertiliser.id);
  const b = await product('প্রো হিউম্যাক্স', fertiliser.id);
  assert.notEqual(a.id, b.id);
  // Editing one product leaves the other untouched.
  await repo.saveResource('products', { name: 'প্রোফার্টি গ্রো ২', slug: a.slug, categoryId: pesticide.id, images: [] }, a.id);

  const { products, categories } = await repo.getAdminSnapshot();
  assert.ok(categories.some((c) => c.id === fertiliser.id) && categories.some((c) => c.id === pesticide.id));
  assert.equal(products.find((p) => p.id === a.id)?.name, 'প্রোফার্টি গ্রো ২');
  assert.equal(products.find((p) => p.id === a.id)?.categoryId, pesticide.id);
  assert.equal(products.find((p) => p.id === b.id)?.name, 'প্রো হিউম্যাক্স');
});

test('a duplicate slug is refused with a clear message instead of replacing another product', { skip }, async () => {
  const cat = (await category('Growth regulators', { slug: 'growth-regulators-test' })) as { id: string };
  const original = await product('Original', cat.id, { slug: 'shared-slug' });
  await assert.rejects(product('Intruder', cat.id, { slug: 'shared-slug' }), /already uses the URL slug/);
  const { products } = await repo.getAdminSnapshot();
  assert.equal(products.find((p) => p.slug === 'shared-slug')?.id, original.id);
  assert.equal(products.find((p) => p.slug === 'shared-slug')?.name, 'Original');
  await assert.rejects(product('Orphan', 'no-such-category'), /category no longer exists/);
  await assert.rejects(repo.deleteResource('categories', cat.id), /still has products/);
});

test('contact messages can be marked read and deleted', { skip }, async () => {
  const message = await repo.saveContact({ name: 'Karim', phone: '+8801700000000', email: '', subject: '', message: 'Do you deliver to Rajshahi?' });
  await repo.updateContactStatus(message.id, 'read');
  assert.equal((await repo.getAdminSnapshot()).contacts.find((c) => c.id === message.id)?.status, 'read');
  await assert.rejects(repo.updateContactStatus('missing-id', 'read'), /not found/);
  await repo.deleteResource('contacts', message.id);
  assert.equal((await repo.getAdminSnapshot()).contacts.some((c) => c.id === message.id), false);
});

test('hidden gallery items stay in the admin list; legacy stored files survive text edits', { skip }, async () => {
  const hidden = (await repo.saveResource('gallery', { title: 'Hidden', mediaType: 'image', sourceType: 'url', mediaUrl: '/uploads/2026-12/a.webp', visible: false })) as { id: string };
  assert.ok((await repo.getAdminSnapshot()).gallery.some((g) => g.id === hidden.id));
  assert.equal((await repo.getPublicGallery()).some((g) => g.id === hidden.id), false);

  // An item uploaded by the old admin: file bytes stored in the database.
  await admin.query(
    `INSERT INTO ${dbName}.gallery_items (id,title,description,category,image,media_type,source_type,mime_type,media_blob,visible,sort_order,created_at)
     VALUES ('legacy','Old','','Brand','','image','blob','image/png',?,1,0,'2025-01-01 00:00:00')`,
    [Buffer.from([0x89, 0x50, 0x4e, 0x47])],
  );
  const legacy = (await repo.getAdminSnapshot()).gallery.find((g) => g.id === 'legacy');
  assert.equal(legacy?.mediaUrl, '/api/gallery-media/legacy/');
  assert.equal('mediaBlob' in (legacy ?? {}), false, 'blobs are not sent to the browser');

  await repo.saveResource('gallery', { ...legacy, title: 'Renamed' }, 'legacy');
  const stored = await repo.getGalleryStoredMedia('legacy');
  assert.equal(stored?.data.length, 4);
  assert.equal((await repo.getAdminSnapshot()).gallery.find((g) => g.id === 'legacy')?.title, 'Renamed');

  await repo.saveResource('gallery', { ...legacy, title: 'Replaced', sourceType: 'url', mediaUrl: '/uploads/2026-12/b.webp', image: '/uploads/2026-12/b.webp' }, 'legacy');
  assert.equal(await repo.getGalleryStoredMedia('legacy'), null);
  assert.equal((await repo.getAdminSnapshot()).gallery.find((g) => g.id === 'legacy')?.mediaUrl, '/uploads/2026-12/b.webp');
});

test('site content and contact details are saved and read back', { skip }, async () => {
  const content = structuredClone(DEFAULT_SITE_CONTENT);
  content.hero.headline = 'ফসলের যত্নে, সবসময়।';
  content.about.heroImage = '/uploads/2026-12/about.webp';
  content.socials = [{ label: 'Facebook', url: 'https://facebook.com/example' }];
  await repo.saveSiteContent(content);
  const saved = await repo.getSiteContent();
  assert.equal(saved.hero.headline, 'ফসলের যত্নে, সবসময়।');
  assert.equal(saved.about.heroImage, '/uploads/2026-12/about.webp');
  assert.deepEqual(saved.socials, content.socials);
  await assert.rejects(repo.saveSiteContent({ ...content, branding: { ...content.branding, logo: 'javascript:alert(1)' } }), /Logo/);

  await repo.saveResource('contactInfo', { phone: '+880 1711-223344', email: 'info@example.com' });
  const info = await repo.getPublicContactInfo();
  assert.equal(info.phone, '+880 1711-223344');
  assert.equal(info.whatsappNumber, '+880 1711-223344');
});

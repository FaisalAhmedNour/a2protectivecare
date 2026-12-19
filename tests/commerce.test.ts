import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildContactMessage,
  buildOrderMessage,
  generateWhatsAppContactUrl,
  generateWhatsAppOrderUrl,
  normalizeWhatsAppNumber,
} from '../src/lib/whatsapp';
import { sanitizeOrder } from '../src/lib/order';
import { toInternationalPhone } from '../src/lib/phone';
import { products } from '../src/data/products';
import { validateContact, submitContact } from '../src/lib/contact';
import { site } from '../src/data/site';
import { DEFAULT_SITE_CONTENT } from '../src/lib/site-content';
test('WhatsApp single inquiry encodes Unicode and punctuation and contains product URL/SKU/quantity', () => {
  const product = { ...products[0], name: 'Care & A+B / বাংলা', price: 120, salePrice: 100 };
  const url = generateWhatsAppOrderUrl({
    product,
    quantity: 2,
    number: '+880 (1700) 000-000',
    origin: 'https://example.com',
  });
  assert.ok(url);
  const parsed = new URL(url);
  assert.equal(parsed.pathname, '/8801700000000');
  const message = parsed.searchParams.get('text')!;
  assert.match(message, /Care & A\+B \/ বাংলা/);
  assert.match(message, /Quantity: 2/);
  assert.match(message, /A2-PGR-001/);
  assert.match(message, /100/);
  assert.match(message, /https:\/\/example.com\/products\/profarty-grow\//);
});
test('multiple products keep individual quantities and include configured prices', () => {
  const message = buildOrderMessage([
    { product: products[0], quantity: 2 },
    { product: products[1], quantity: 1 },
  ]);
  assert.match(message, /1\. প্রোফার্টি গ্রো/);
  assert.match(message, /2\. প্রো হিউম্যাক্স/);
  assert.match(message, /Quantity: 2/);
  assert.match(message, /Quantity: 1/);
  assert.match(message, /Unit price: ৳480/);
});
test('no URL is generated for missing or invalid number', () => {
  for (const number of ['', '[WHATSAPP NUMBER]', 'javascript:1', '123', '0000000000'])
    assert.equal(generateWhatsAppOrderUrl({ product: products[0], number }), null);
  assert.equal(normalizeWhatsAppNumber('+880 1700 000000'), '8801700000000');
});
test('numbers without a country code get Bangladesh (+88) added; numbers with one are kept', () => {
  for (const typed of ['01712-345678', '01712345678', '1712345678', '8801712345678', '+88 01712 345678', '+8801712345678', '008801712345678', '+01712345678'])
    assert.equal(toInternationalPhone(typed), '8801712345678', typed);
  assert.equal(toInternationalPhone('02-9123456'), '88029123456');
  assert.equal(toInternationalPhone('+44 7911 123456'), '447911123456');
  assert.equal(toInternationalPhone('+1 415 555 1234'), '14155551234');
  for (const bad of ['', '123', '0000000000', '+880 0171', 'abc']) assert.equal(toInternationalPhone(bad), null, bad);
  const url = generateWhatsAppOrderUrl({ product: products[0], number: '01749-820000', origin: 'https://example.com' });
  assert.ok(url?.startsWith('https://wa.me/8801749820000?text='));
});
test('empty orders and invalid quantities are rejected', () => {
  assert.throws(() => buildOrderMessage([]));
  for (const quantity of [0, -1, 100, NaN, 1.5])
    assert.throws(() => buildOrderMessage([{ product: products[0], quantity }]));
});
test('stale, malformed and malicious order records are discarded; duplicates merge and cap', () => {
  const known = new Set(products.map((p) => p.id));
  const isKnown = (id: string) => known.has(id);
  assert.deepEqual(sanitizeOrder(null), []);
  assert.deepEqual(
    sanitizeOrder([
      { productId: 'gone', quantity: 1 },
      null,
      {},
      { productId: products[0].id, quantity: '3' },
      { productId: products[0].id, quantity: -1 },
    ], isKnown),
    [],
  );
  assert.deepEqual(
    sanitizeOrder([
      { productId: products[0].id, quantity: 98 },
      { productId: products[0].id, quantity: 3 },
    ], isKnown),
    [{ productId: products[0].id, quantity: 99 }],
  );
  // Without a catalog yet (first render), well-formed lines are kept and checked later.
  assert.deepEqual(sanitizeOrder([{ productId: 'admin-added', quantity: 2 }]), [{ productId: 'admin-added', quantity: 2 }]);
});
test('WhatsApp messages use the admin-edited templates', () => {
  const templates = {
    ...DEFAULT_SITE_CONTENT.whatsapp,
    orderGreeting: 'আসসালামু আলাইকুম, অর্ডার:',
    orderClosing: 'ধন্যবাদ।',
    singleOrderGreeting: 'এই পণ্যটি চাই:',
  };
  const list = buildOrderMessage(
    [
      { product: products[0], quantity: 1 },
      { product: products[1], quantity: 2 },
    ],
    'https://example.com',
    templates,
  );
  assert.match(list, /^আসসালামু আলাইকুম, অর্ডার:/);
  assert.match(list, /ধন্যবাদ।$/);
  assert.match(buildOrderMessage([{ product: products[0], quantity: 1 }], 'https://example.com', templates), /^এই পণ্যটি চাই:/);
  assert.ok(buildOrderMessage([{ product: products[0], quantity: 1 }]).startsWith(DEFAULT_SITE_CONTENT.whatsapp.singleOrderGreeting));
});
const contact = {
  name: 'Test Person',
  phone: '+8801700000000',
  email: 'test@example.com',
  subject: 'Catalog inquiry',
  message: 'Please confirm product availability.',
};
test('contact validates lengths and identifiers', () => {
  assert.equal(validateContact(contact), null);
  assert.equal(validateContact({ ...contact, email: '', subject: '' }), null);
  assert.ok(validateContact({ ...contact, name: 'x' }));
  assert.ok(validateContact({ ...contact, email: 'invalid' }));
  assert.ok(validateContact({ ...contact, message: 'hi' }));
  assert.ok(validateContact({ ...contact, phone: 'no phone' }));
});
test('contact form WhatsApp message carries every filled field and skips empty optional ones', () => {
  const full = buildContactMessage({ ...contact, message: 'আমার জমির জন্য কোন সার ভালো?' });
  for (const part of ['Name: Test Person', 'Phone: +8801700000000', 'Email: test@example.com', 'Subject: Catalog inquiry'])
    assert.ok(full.includes(part), part);
  assert.ok(full.endsWith('\n\nআমার জমির জন্য কোন সার ভালো?'));
  const short = buildContactMessage({ ...contact, email: ' ', subject: '' });
  assert.ok(!short.includes('Email:') && !short.includes('Subject:'));
  const url = generateWhatsAppContactUrl(full, '+880 1700-000000');
  assert.ok(url?.startsWith('https://wa.me/8801700000000?text='));
  assert.equal(decodeURIComponent(url!.split('?text=')[1]), full);
  assert.equal(generateWhatsAppContactUrl(full, null), null);
});
test('local contact endpoint can acknowledge a saved message', async () => {
  const originalEndpoint = site.contactEndpoint;
  const originalFetch = globalThis.fetch;
  site.contactEndpoint = 'https://contact.example.test/inquiries';
  globalThis.fetch = async () => new Response(JSON.stringify({ success: true }), { status: 200 });
  try { assert.equal((await submitContact(contact)).status, 'sent'); }
  finally { site.contactEndpoint = originalEndpoint; globalThis.fetch = originalFetch; }
});
test('configured contact requires explicit server acknowledgement and preserves failures', async () => {
  const originalEndpoint = site.contactEndpoint;
  const originalFetch = globalThis.fetch;
  site.contactEndpoint = 'https://contact.example.test/inquiries';
  try {
    globalThis.fetch = async () => new Response(JSON.stringify({ success: true }), { status: 200 });
    assert.equal((await submitContact(contact)).status, 'sent');
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ success: false }), { status: 200 });
    await assert.rejects(submitContact(contact), /Delivery was not confirmed/);
    globalThis.fetch = async () => new Response('Unavailable', { status: 503 });
    await assert.rejects(submitContact(contact), /could not accept/);
    site.contactEndpoint = 'http://contact.example.test/inquiries';
    await assert.rejects(submitContact(contact), /not configured correctly/);
  } finally {
    site.contactEndpoint = originalEndpoint;
    globalThis.fetch = originalFetch;
  }
});

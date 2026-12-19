import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SITE_CONTENT,
  SITE_CONTENT_FIELDS,
  getPath,
  isSafeLink,
  isSafeMediaUrl,
  sanitizeSiteContent,
} from '../src/lib/site-content';

function leaves(value: unknown, prefix = ''): string[] {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return Object.entries(value).flatMap(([key, child]) => leaves(child, prefix ? `${prefix}.${key}` : key));
  }
  if (Array.isArray(value)) {
    return value.flatMap((child, index) => leaves(child, `${prefix}.${index}`));
  }
  return [prefix];
}

test('every default text and image can be edited in the admin, and every field has a default', () => {
  const editable = new Set(SITE_CONTENT_FIELDS.map((field) => field.path));
  const defaults = leaves({ ...DEFAULT_SITE_CONTENT, socials: undefined }).filter((path) => path !== 'socials');
  assert.deepEqual(defaults.filter((path) => !editable.has(path)), []);
  for (const path of editable) assert.notEqual(getPath(DEFAULT_SITE_CONTENT, path), undefined, path);
  assert.equal(editable.size, SITE_CONTENT_FIELDS.length, 'duplicate field paths');
});

test('stored content is merged over the defaults; bad stored values fall back quietly', () => {
  const content = sanitizeSiteContent({
    hero: { headline: '  New headline  ', image: 'javascript:alert(1)' },
    story: { title: '' },
    about: { heroImage: '/uploads/2026-12/abc.webp' },
    seo: { indexing: 'yes' },
    extra: { ignored: true },
  });
  assert.equal(content.hero.headline, 'New headline');
  assert.equal(content.hero.image, DEFAULT_SITE_CONTENT.hero.image);
  assert.equal(content.story.title, DEFAULT_SITE_CONTENT.story.title, 'required fields keep their default when empty');
  assert.equal(content.about.heroImage, '/uploads/2026-12/abc.webp');
  assert.equal(content.seo.indexing, false);
  assert.equal('extra' in content, false);
  assert.deepEqual(sanitizeSiteContent(null), DEFAULT_SITE_CONTENT);
});

test('optional texts can be cleared to hide them', () => {
  const content = sanitizeSiteContent({ hero: { caption: '' }, story: { caption: '' }, about: { heroImage: '' } }, { strict: true });
  assert.equal(content.hero.caption, '');
  assert.equal(content.story.caption, '');
  assert.equal(content.about.heroImage, '');
});

test('admin saves reject unsafe or oversized values with a message naming the field', () => {
  assert.throws(() => sanitizeSiteContent({ branding: { logo: 'javascript:alert(1)' } }, { strict: true }), /Logo/);
  assert.throws(() => sanitizeSiteContent({ hero: { primaryHref: 'javascript:alert(1)' } }, { strict: true }), /Main button link/);
  assert.throws(() => sanitizeSiteContent({ hero: { headline: 'x'.repeat(201) } }, { strict: true }), /Headline/);
  assert.throws(() => sanitizeSiteContent({ seo: { indexing: 'yes' } }, { strict: true }), /index/);
  assert.throws(() => sanitizeSiteContent({ socials: [{ label: 'Facebook', url: 'javascript:alert(1)' }] }, { strict: true }), /Facebook/);
  assert.doesNotThrow(() => sanitizeSiteContent(DEFAULT_SITE_CONTENT, { strict: true }));
});

test('social links are cleaned and capped', () => {
  const socials = Array.from({ length: 20 }, (_, i) => ({ label: `Link ${i}`, url: `https://example.com/${i}` }));
  const content = sanitizeSiteContent({ socials: [{ label: '', url: '' }, ...socials] });
  assert.equal(content.socials.length, 11);
  assert.deepEqual(sanitizeSiteContent({ socials: [{ label: 'Bad', url: 'ftp://x' }] }).socials, []);
});

test('media and link checks allow site paths and https, nothing scriptable', () => {
  for (const ok of ['/images/hero.webp', '/uploads/2026-12/a.webp', 'https://cdn.example.com/a.png', '']) assert.ok(isSafeMediaUrl(ok), ok);
  for (const bad of ['javascript:alert(1)', 'data:image/png;base64,AAA', '//evil.example/a.png', '/images/../.env', 'https://a b']) assert.ok(!isSafeMediaUrl(bad), bad);
  assert.ok(isSafeLink('mailto:hello@example.com'));
  assert.ok(isSafeLink('tel:+8801700000000'));
  assert.ok(!isSafeLink('javascript:void(0)'));
});

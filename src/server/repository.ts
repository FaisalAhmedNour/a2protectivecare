import { randomUUID } from 'node:crypto';
import { cache } from 'react';
import { categories as seedCategories } from '@/data/categories';
import { gallery as seedGallery } from '@/data/gallery';
import { products as seedProducts } from '@/data/products';
import { COMPANY_ADDRESS } from '@/data/site';
import { team as seedTeam } from '@/data/team';
import { sanitizeSiteContent, type SiteContent } from '@/lib/site-content';
import type { Category, Product, TeamMember } from '@/types/catalog';
import { execute, friendlyDbError, hasDatabase, isoDate, query, sqlDateTime } from './db';
import type { RowDataPacket } from './mysql-optional';
import type { AdminSnapshot, ContactInfo, ContactMessage, Customer, GalleryRecord, Inquiry, InquiryItem } from './models';
import { hashSecret, normalizePhone, validateCategory, validateContactInfo, validateCustomer, validateGallery, validateProduct, validateTeamMember } from './validation';

/*
 * Data access. With MySQL configured (DATABASE_URL or DB_HOST/DB_NAME/DB_USER) the database is the
 * only source of truth and write failures are reported to the caller. Without it, an in-memory
 * adapter seeded from src/data keeps local development usable; its data is lost on restart.
 */

const now = () => new Date().toISOString();
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export const defaultContactInfo: ContactInfo = validateContactInfo({ address: COMPANY_ADDRESS });

declare global {
  var __a2_memory: AdminSnapshot | undefined;
  var __a2_site_content: SiteContent | undefined;
}

const memory: AdminSnapshot = (globalThis.__a2_memory ??= {
  products: clone(seedProducts),
  categories: clone(seedCategories),
  team: clone(seedTeam),
  gallery: seedGallery.map((item) => ({ ...clone(item), mediaType: 'image', sourceType: 'url', mediaUrl: item.image, visible: true })),
  customers: [],
  contacts: [],
  inquiries: [],
  contactInfo: clone(defaultContactInfo),
});

export function usingDatabase() { return hasDatabase(); }

function parse<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value !== 'string') return value as T;
  try { return JSON.parse(value) as T; } catch { return fallback; }
}

/* ------------------------------------------------------------------ row mapping */

function mapProduct(row: RowDataPacket): Product {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    slug: String(row.slug ?? ''),
    sku: row.sku ? String(row.sku) : undefined,
    categoryId: String(row.category_id ?? ''),
    shortDescription: String(row.short_description ?? ''),
    description: String(row.description ?? ''),
    price: row.price == null ? undefined : Number(row.price),
    salePrice: row.sale_price == null ? undefined : Number(row.sale_price),
    featured: Boolean(row.featured),
    newArrival: Boolean(row.new_arrival),
    inStock: row.in_stock == null ? undefined : Boolean(row.in_stock),
    images: parse<string[]>(row.images, []),
    features: parse<string[]>(row.features, []),
    specifications: parse<Product['specifications']>(row.specifications, undefined) ?? undefined,
    sample: false,
  };
}

function mapCategory(row: RowDataPacket): Category {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    slug: String(row.slug ?? ''),
    description: String(row.description ?? ''),
    image: String(row.image ?? ''),
    featured: Boolean(row.featured),
    order: Number(row.sort_order ?? 0),
  };
}

function mapTeam(row: RowDataPacket): TeamMember {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    designation: String(row.designation ?? ''),
    photo: row.photo ? String(row.photo) : undefined,
    bio: String(row.bio ?? ''),
    order: Number(row.sort_order ?? 0),
    social: parse<TeamMember['social']>(row.social, undefined) ?? undefined,
  };
}

/** Legacy uploads stored inside the database are served by /api/gallery-media/<id>/ instead of inlined. */
export const galleryMediaUrl = (id: string) => `/api/gallery-media/${encodeURIComponent(id)}/`;

const GALLERY_COLUMNS = `id, title, description, category, media_type, source_type, mime_type, visible, sort_order, created_at,
  CASE WHEN image LIKE 'data:%' THEN '' ELSE image END AS image,
  CASE WHEN media_url LIKE 'data:%' THEN '' ELSE media_url END AS media_url,
  (media_blob IS NOT NULL OR image LIKE 'data:%') AS has_stored_media`;

function mapGallery(row: RowDataPacket): GalleryRecord {
  const id = String(row.id);
  const mediaType = row.media_type === 'video' ? 'video' : 'image';
  const stored = Boolean(Number(row.has_stored_media));
  const storedUrl = stored ? galleryMediaUrl(id) : undefined;
  const mediaUrl = row.media_url ? String(row.media_url) : storedUrl;
  return {
    id,
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    category: String(row.category || 'Visual Showcase'),
    image: String(row.image || (mediaType === 'image' ? storedUrl : '') || '/images/hero.webp'),
    mediaUrl,
    mediaType,
    sourceType: row.source_type === 'blob' ? 'blob' : 'url',
    mimeType: row.mime_type ? String(row.mime_type) : undefined,
    order: Number(row.sort_order ?? 0),
    visible: Boolean(row.visible),
  };
}

function mapCustomer(row: RowDataPacket): Customer {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    phone: String(row.phone ?? ''),
    address: String(row.address ?? ''),
    createdAt: isoDate(row.created_at),
    updatedAt: isoDate(row.updated_at),
    inquiryCount: Number(row.inquiry_count ?? 0),
  };
}

function mapContact(row: RowDataPacket): ContactMessage {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    phone: String(row.phone ?? ''),
    email: String(row.email ?? ''),
    subject: String(row.subject ?? ''),
    message: String(row.message ?? ''),
    status: (['new', 'read', 'archived'].includes(String(row.status)) ? row.status : 'new') as ContactMessage['status'],
    createdAt: isoDate(row.created_at),
  };
}

function mapInquiry(row: RowDataPacket, customers: Customer[]): Inquiry {
  const customerId = String(row.customer_id ?? '');
  const customer = customers.find((c) => c.id === customerId);
  return {
    id: String(row.id),
    customerId,
    customerName: customer?.name ?? '',
    customerPhone: customer?.phone ?? '',
    customerAddress: customer?.address ?? '',
    items: parse<InquiryItem[]>(row.items, []),
    total: row.total == null ? undefined : Number(row.total),
    whatsappMessage: String(row.whatsapp_message ?? ''),
    createdAt: isoDate(row.created_at),
  };
}

function readContactInfo(raw: Partial<ContactInfo>) {
  try {
    return validateContactInfo(raw);
  } catch {
    return validateContactInfo({ ...raw, email: '', mapUrl: '' });
  }
}

/* ------------------------------------------------------------------ public reads */

const lastReported = new Map<string, number>();
const REPORT_EVERY_MS = 10 * 60 * 1000;

/** Logs a failed public read at most once per distinct error every 10 minutes. */
function reportReadFailure(label: string, error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const now = Date.now();
  if (now - (lastReported.get(message) ?? -Infinity) < REPORT_EVERY_MS) return;
  lastReported.set(message, now);
  // A warning, not an error: the page still works, on the bundled catalog.
  console.warn(`[repository] Database unavailable (${message}) while reading ${label}; showing the bundled catalog.`);
}

/** Runs a public read; if the database is unreachable the site keeps working on the bundled data. */
async function publicRead<T>(label: string, fromDb: () => Promise<T>, fallback: () => T): Promise<T> {
  if (!usingDatabase()) return fallback();
  try {
    return await fromDb();
  } catch (error) {
    reportReadFailure(label, error);
    return fallback();
  }
}

export const getPublicProducts = cache(() =>
  publicRead(
    'products',
    async () => (await query('SELECT * FROM products ORDER BY created_at DESC')).map(mapProduct),
    () => clone(memory.products),
  ),
);

export const getPublicCategories = cache(() =>
  publicRead(
    'categories',
    async () => (await query('SELECT * FROM categories ORDER BY sort_order ASC, created_at DESC')).map(mapCategory),
    () => clone([...memory.categories].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))),
  ),
);

export const getPublicTeam = cache(() =>
  publicRead(
    'team',
    async () => (await query('SELECT * FROM team_members ORDER BY sort_order ASC, created_at DESC')).map(mapTeam),
    () => clone([...memory.team].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))),
  ),
);

export const getPublicGallery = cache(() =>
  publicRead(
    'gallery',
    async () => (await query(`SELECT ${GALLERY_COLUMNS} FROM gallery_items WHERE visible = 1 ORDER BY sort_order ASC, created_at DESC`)).map(mapGallery),
    () => clone(memory.gallery.filter((item) => item.visible !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))),
  ),
);

const settingRow = async (key: string) => {
  const rows = await query('SELECT setting_value FROM site_settings WHERE setting_key = ?', [key]);
  return rows[0]?.setting_value as string | undefined;
};

export const getPublicContactInfo = cache(() =>
  publicRead(
    'contact info',
    async () => {
      const raw = await settingRow('contact_info');
      return raw ? readContactInfo(parse<Partial<ContactInfo>>(raw, {})) : clone(defaultContactInfo);
    },
    () => clone(memory.contactInfo),
  ),
);

export const getSiteContent = cache(() =>
  publicRead(
    'site content',
    async () => sanitizeSiteContent(parse<unknown>(await settingRow('site_content'), {})),
    () => sanitizeSiteContent(globalThis.__a2_site_content ?? {}),
  ),
);

/* ------------------------------------------------------------------ admin reads */

/** Everything the admin workspace shows, hidden gallery items included. Throws if the database fails. */
export async function getAdminSnapshot(): Promise<AdminSnapshot> {
  if (!usingDatabase()) return clone(memory);
  const [products, categories, team, gallery, customerRows, contacts, inquiries, contactSetting] = await Promise.all([
    query('SELECT * FROM products ORDER BY created_at DESC'),
    query('SELECT * FROM categories ORDER BY sort_order ASC, created_at DESC'),
    query('SELECT * FROM team_members ORDER BY sort_order ASC, created_at DESC'),
    query(`SELECT ${GALLERY_COLUMNS} FROM gallery_items ORDER BY sort_order ASC, created_at DESC`),
    query('SELECT c.*, COUNT(i.id) AS inquiry_count FROM customers c LEFT JOIN inquiries i ON i.customer_id = c.id GROUP BY c.id ORDER BY c.updated_at DESC'),
    query('SELECT * FROM contact_messages ORDER BY created_at DESC'),
    query('SELECT * FROM inquiries ORDER BY created_at DESC'),
    settingRow('contact_info'),
  ]);
  const customers = customerRows.map(mapCustomer);
  return {
    products: products.map(mapProduct),
    categories: categories.map(mapCategory),
    team: team.map(mapTeam),
    gallery: gallery.map(mapGallery),
    customers,
    contacts: contacts.map(mapContact),
    inquiries: inquiries.map((row) => mapInquiry(row, customers)),
    contactInfo: contactSetting ? readContactInfo(parse<Partial<ContactInfo>>(contactSetting, {})) : clone(defaultContactInfo),
  };
}

/** Stored media for legacy gallery uploads (database BLOB or inline data URL). */
export async function getGalleryStoredMedia(id: string) {
  if (!usingDatabase()) {
    const item = memory.gallery.find((g) => g.id === id);
    const dataUrl = item?.mediaBlob || (item?.image?.startsWith('data:') ? item.image : '');
    if (!item || !dataUrl) return null;
    const [, mime = 'application/octet-stream', base64 = ''] = /^data:([^;,]+)?;base64,(.*)$/s.exec(dataUrl) ?? [];
    return { data: Buffer.from(base64, 'base64'), mimeType: mime, visible: item.visible !== false };
  }
  const rows = await query('SELECT media_blob, image, mime_type, visible FROM gallery_items WHERE id = ?', [id]);
  const row = rows[0];
  if (!row) return null;
  if (row.media_blob) {
    return { data: Buffer.from(row.media_blob as Uint8Array), mimeType: String(row.mime_type || 'application/octet-stream'), visible: Boolean(row.visible) };
  }
  const match = /^data:([^;,]+)?;base64,(.*)$/s.exec(String(row.image || ''));
  if (!match) return null;
  return { data: Buffer.from(match[2], 'base64'), mimeType: match[1] || 'application/octet-stream', visible: Boolean(row.visible) };
}

/* ------------------------------------------------------------------ customers & inquiries */

export async function upsertCustomer(input: { name: string; phone: string; address: string }): Promise<Customer> {
  const phone = normalizePhone(input.phone);
  const name = input.name.trim();
  const address = input.address.trim();
  if (usingDatabase()) {
    const stamp = sqlDateTime();
    try {
      // phone is UNIQUE: a returning customer updates the existing row and keeps its id.
      await execute(
        'INSERT INTO customers (id,name,phone,address,created_at,updated_at) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name), address=VALUES(address), updated_at=VALUES(updated_at)',
        [randomUUID(), name, phone, address, stamp, stamp],
      );
      const [row] = await query('SELECT * FROM customers WHERE phone = ?', [phone]);
      if (!row) throw new Error('Customer row missing after upsert.');
      return mapCustomer(row);
    } catch (error) {
      throw friendlyDbError(error);
    }
  }
  const existing = memory.customers.find((customer) => customer.phone === phone);
  if (existing) {
    Object.assign(existing, { name, address, updatedAt: now() });
    return clone(existing);
  }
  const customer: Customer = { id: randomUUID(), name, phone, address, createdAt: now(), updatedAt: now(), inquiryCount: 0 };
  memory.customers.unshift(customer);
  return clone(customer);
}

export async function createInquiry(input: { customer: Customer; items: InquiryItem[]; whatsappMessage: string }): Promise<Inquiry> {
  const items = input.items.filter((item) => item.quantity > 0);
  if (!items.length) throw new Error('Add at least one product.');
  const inquiry: Inquiry = {
    id: randomUUID(),
    customerId: input.customer.id,
    customerName: input.customer.name,
    customerPhone: input.customer.phone,
    customerAddress: input.customer.address,
    items,
    total: items.every((item) => item.subtotal !== undefined) ? items.reduce((sum, item) => sum + (item.subtotal || 0), 0) : undefined,
    whatsappMessage: input.whatsappMessage,
    createdAt: now(),
  };
  if (usingDatabase()) {
    try {
      await execute('INSERT INTO inquiries (id,customer_id,items,total,whatsapp_message,created_at) VALUES (?,?,?,?,?,?)', [
        inquiry.id, inquiry.customerId, JSON.stringify(inquiry.items), inquiry.total ?? null, inquiry.whatsappMessage, sqlDateTime(),
      ]);
    } catch (error) {
      throw friendlyDbError(error);
    }
    return inquiry;
  }
  memory.inquiries.unshift(inquiry);
  const customer = memory.customers.find((c) => c.id === inquiry.customerId);
  if (customer) customer.inquiryCount = (customer.inquiryCount || 0) + 1;
  return clone(inquiry);
}

/* ------------------------------------------------------------------ contact messages */

export async function saveContact(input: Pick<ContactMessage, 'name' | 'phone' | 'email' | 'subject' | 'message'>) {
  const contact: ContactMessage = {
    id: randomUUID(),
    name: input.name.trim(),
    phone: normalizePhone(input.phone),
    email: input.email?.trim() || '',
    subject: input.subject?.trim() || '',
    message: input.message.trim(),
    status: 'new',
    createdAt: now(),
  };
  if (usingDatabase()) {
    try {
      await execute('INSERT INTO contact_messages (id,name,phone,email,subject,message,status,created_at) VALUES (?,?,?,?,?,?,?,?)', [
        contact.id, contact.name, contact.phone, contact.email, contact.subject, contact.message, contact.status, sqlDateTime(),
      ]);
    } catch (error) {
      throw friendlyDbError(error);
    }
    return contact;
  }
  memory.contacts.unshift(contact);
  return clone(contact);
}

export async function updateContactStatus(id: string, status: ContactMessage['status']) {
  if (usingDatabase()) {
    let affectedRows = 0;
    try {
      ({ affectedRows } = await execute('UPDATE contact_messages SET status = ? WHERE id = ?', [status, id]));
    } catch (error) {
      throw friendlyDbError(error);
    }
    if (!affectedRows) throw new Error('Contact message not found.');
    return { id, status };
  }
  const contact = memory.contacts.find((item) => item.id === id);
  if (!contact) throw new Error('Contact message not found.');
  contact.status = status;
  return clone(contact);
}

/* ------------------------------------------------------------------ admin authentication */

export async function authenticateAdmin(email: string, password: string, credentials: { email: string; password: string }) {
  if (email.trim().toLowerCase() !== credentials.email.toLowerCase() || hashSecret(password) !== hashSecret(credentials.password)) return null;
  if (usingDatabase()) {
    try {
      await execute(
        'INSERT INTO admin_users (id,email,password_hash,role,created_at) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE email=VALUES(email), password_hash=VALUES(password_hash)',
        ['env-admin', credentials.email, hashSecret(credentials.password), 'admin', sqlDateTime()],
      );
    } catch (error) {
      console.warn('[repository] admin_users sync failed; continuing with environment credentials.', error);
    }
  }
  return { id: 'env-admin', email: credentials.email, role: 'admin' as const, createdAt: now() };
}

/* ------------------------------------------------------------------ settings */

async function saveSetting(key: string, value: unknown) {
  try {
    await execute('CREATE TABLE IF NOT EXISTS site_settings (setting_key VARCHAR(100) PRIMARY KEY, setting_value LONGTEXT NOT NULL, updated_at DATETIME NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci');
    await execute(
      'INSERT INTO site_settings (setting_key, setting_value, updated_at) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value), updated_at=VALUES(updated_at)',
      [key, JSON.stringify(value), sqlDateTime()],
    );
  } catch (error) {
    throw friendlyDbError(error);
  }
}

export async function saveSiteContent(input: unknown) {
  const content = sanitizeSiteContent(input, { strict: true });
  if (usingDatabase()) await saveSetting('site_content', content);
  else globalThis.__a2_site_content = content;
  return content;
}

/* ------------------------------------------------------------------ admin writes */

export type AdminResource = keyof AdminSnapshot;

async function rowExists(table: string, id: string) {
  return (await query(`SELECT id FROM ${table} WHERE id = ?`, [id])).length > 0;
}

/** UPDATE when the id exists, INSERT otherwise. Never uses ON DUPLICATE KEY, which would silently overwrite a different row that shares a unique slug or phone. */
async function writeRow(table: string, id: string, columns: Record<string, unknown>, insertOnly: Record<string, unknown>, messages: Parameters<typeof friendlyDbError>[1]) {
  try {
    if (await rowExists(table, id)) {
      const keys = Object.keys(columns);
      await execute(`UPDATE ${table} SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, [...keys.map((k) => columns[k]), id]);
    } else {
      const all: Record<string, unknown> = { id, ...columns, ...insertOnly };
      const keys = Object.keys(all);
      await execute(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`, keys.map((k) => all[k]));
    }
  } catch (error) {
    throw friendlyDbError(error, messages);
  }
}

function upsertMemory<T extends { id: string }>(list: T[], record: T) {
  const index = list.findIndex((item) => item.id === record.id);
  if (index >= 0) list[index] = { ...list[index], ...record };
  else list.unshift(record);
}

function assertUniqueInMemory<T extends { id: string }>(list: T[], record: T, key: keyof T, message: string) {
  if (list.some((item) => item.id !== record.id && item[key] === record[key])) throw new Error(message);
}

export async function saveResource(resource: AdminResource, input: Record<string, unknown>, id?: string) {
  const db = usingDatabase();
  const stamp = sqlDateTime();

  if (resource === 'contactInfo') {
    const validated = validateContactInfo(input as Partial<ContactInfo>);
    if (db) await saveSetting('contact_info', validated);
    else memory.contactInfo = validated;
    return validated;
  }

  if (resource === 'contacts') {
    const targetId = id || String(input.id || '');
    if (!targetId || !['new', 'read', 'archived'].includes(String(input.status))) throw new Error('Only the status of a contact message can be changed.');
    return updateContactStatus(targetId, input.status as ContactMessage['status']);
  }

  if (resource === 'products') {
    const value = validateProduct(input as Partial<Product>);
    const product: Product = { ...value, id: id || String(value.id || randomUUID()), sample: Boolean(value.sample) } as Product;
    const duplicate = `Another product already uses the URL slug “${product.slug}”. Choose a different slug.`;
    if (db) {
      await writeRow('products', product.id, {
        name: product.name, slug: product.slug, sku: product.sku || null, category_id: product.categoryId,
        short_description: product.shortDescription, description: product.description,
        price: product.price ?? null, sale_price: product.salePrice ?? null,
        featured: product.featured ? 1 : 0, new_arrival: product.newArrival ? 1 : 0,
        in_stock: product.inStock == null ? null : product.inStock ? 1 : 0,
        images: JSON.stringify(product.images || []), features: JSON.stringify(product.features || []),
        specifications: JSON.stringify(product.specifications || null), updated_at: stamp,
      }, { created_at: stamp }, { duplicate, missingParent: 'The selected category no longer exists. Choose another category.' });
    } else {
      assertUniqueInMemory(memory.products, product, 'slug', duplicate);
      if (!memory.categories.some((c) => c.id === product.categoryId)) throw new Error('The selected category no longer exists. Choose another category.');
      upsertMemory(memory.products, product);
    }
    return product;
  }

  if (resource === 'categories') {
    const value = validateCategory(input as Partial<Category>);
    const category: Category = { ...value, id: id || String(value.id || randomUUID()) } as Category;
    const duplicate = `Another category already uses the URL slug “${category.slug}”. Choose a different slug.`;
    if (db) {
      await writeRow('categories', category.id, {
        name: category.name, slug: category.slug, description: category.description, image: category.image,
        featured: category.featured === false ? 0 : 1, sort_order: category.order ?? 0,
      }, { created_at: stamp }, { duplicate });
    } else {
      assertUniqueInMemory(memory.categories, category, 'slug', duplicate);
      upsertMemory(memory.categories, category);
    }
    return category;
  }

  if (resource === 'customers') {
    const value = validateCustomer(input as Partial<Customer>);
    const customerId = id || String(value.id || randomUUID());
    const duplicate = `Another customer already uses the phone number ${value.phone}.`;
    if (db) {
      await writeRow('customers', customerId, { name: value.name, phone: value.phone, address: value.address, updated_at: stamp }, { created_at: stamp }, { duplicate });
      const [row] = await query('SELECT * FROM customers WHERE id = ?', [customerId]);
      return row ? mapCustomer(row) : null;
    }
    const existing = memory.customers.find((c) => c.id === customerId);
    const customer: Customer = { id: customerId, name: value.name, phone: value.phone, address: value.address, createdAt: existing?.createdAt || now(), updatedAt: now(), inquiryCount: existing?.inquiryCount || 0 };
    assertUniqueInMemory(memory.customers, customer, 'phone', duplicate);
    upsertMemory(memory.customers, customer);
    return customer;
  }

  if (resource === 'gallery') {
    const recordId = id || String(input.id || randomUUID());
    const legacyStored = input.sourceType === 'blob' && !input.mediaBlob;
    let hasStoredBlob = false;
    if (legacyStored) {
      hasStoredBlob = db
        ? (await query("SELECT id FROM gallery_items WHERE id = ? AND (media_blob IS NOT NULL OR image LIKE 'data:%')", [recordId])).length > 0
        : Boolean(memory.gallery.find((g) => g.id === recordId)?.mediaBlob);
    }
    const validated = validateGallery(input as Parameters<typeof validateGallery>[0], { hasStoredBlob });
    const record = { ...validated, id: recordId } as GalleryRecord;
    if (db) {
      const columns: Record<string, unknown> = {
        title: record.title, description: record.description || '', category: record.category || 'Visual Showcase',
        media_type: record.mediaType || 'image', source_type: record.sourceType || 'url',
        mime_type: record.mimeType || null, visible: record.visible !== false ? 1 : 0, sort_order: record.order || 0,
      };
      if (record.mediaBlob) {
        columns.media_blob = Buffer.from(String(record.mediaBlob).split(',').pop() || '', 'base64');
        columns.image = record.mediaType === 'image' ? '' : record.image || '/images/hero.webp';
        columns.media_url = null;
      } else if (!hasStoredBlob) {
        // Stored-media URLs point back at /api/gallery-media and must not be saved as the source.
        const isStoredUrl = (value?: string) => Boolean(value?.startsWith('/api/gallery-media/'));
        columns.image = isStoredUrl(record.image) ? '/images/hero.webp' : record.image || record.mediaUrl || '/images/hero.webp';
        columns.media_url = isStoredUrl(record.mediaUrl) ? null : record.mediaUrl || null;
        columns.media_blob = null;
      }
      await writeRow('gallery_items', record.id, columns, { created_at: stamp, image: columns.image ?? '/images/hero.webp' }, {});
      const [row] = await query(`SELECT ${GALLERY_COLUMNS} FROM gallery_items WHERE id = ?`, [record.id]);
      return row ? mapGallery(row) : record;
    }
    const existing = memory.gallery.find((g) => g.id === record.id);
    upsertMemory(memory.gallery, { ...record, mediaBlob: record.mediaBlob || (hasStoredBlob ? existing?.mediaBlob : undefined) });
    return record;
  }

  if (resource === 'team') {
    const value = validateTeamMember(input as Partial<TeamMember>);
    const member: TeamMember = { ...value, id: id || String(value.id || randomUUID()) } as TeamMember;
    if (db) {
      await writeRow('team_members', member.id, {
        name: member.name, designation: member.designation, photo: member.photo || null, bio: member.bio,
        social: JSON.stringify(member.social || []), sort_order: member.order ?? 0,
      }, { created_at: stamp }, {});
    } else {
      upsertMemory(memory.team, member);
    }
    return member;
  }

  throw new Error('This record type cannot be edited here.');
}

const TABLES: Partial<Record<AdminResource, string>> = {
  products: 'products',
  categories: 'categories',
  team: 'team_members',
  gallery: 'gallery_items',
  customers: 'customers',
  contacts: 'contact_messages',
  inquiries: 'inquiries',
};

export async function deleteResource(resource: AdminResource, id: string) {
  const table = TABLES[resource];
  if (!table) throw new Error('This record type cannot be deleted.');
  if (usingDatabase()) {
    try {
      await execute(`DELETE FROM ${table} WHERE id = ?`, [id]);
    } catch (error) {
      throw friendlyDbError(error, {
        inUse: resource === 'categories'
          ? 'This category still has products. Move or delete those products first.'
          : resource === 'customers'
            ? 'This customer has inquiries. Delete their inquiries first.'
            : 'This record is still in use and cannot be deleted.',
      });
    }
    return true;
  }
  if (resource === 'categories' && memory.products.some((p) => p.categoryId === id)) throw new Error('This category still has products. Move or delete those products first.');
  if (resource === 'customers' && memory.inquiries.some((i) => i.customerId === id)) throw new Error('This customer has inquiries. Delete their inquiries first.');
  const list = memory[resource] as unknown as { id: string }[];
  const index = list.findIndex((item) => item.id === id);
  if (index >= 0) list.splice(index, 1);
  return true;
}

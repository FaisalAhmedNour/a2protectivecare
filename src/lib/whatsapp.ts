import { site } from '@/data/site';
import { DEFAULT_SITE_CONTENT, type WhatsAppTemplates } from '@/lib/site-content';
import type { Product } from '@/types/catalog';
import type { ContactInput } from './contact';
import { toInternationalPhone } from './phone';
import { formatPrice } from './utils';
export interface OrderItem {
  product: Pick<Product, 'name' | 'slug' | 'sku' | 'price' | 'salePrice' | 'sample'>;
  quantity: number;
}
/** Digits for a wa.me link; numbers without a country code are taken as Bangladeshi (+880). */
export function normalizeWhatsAppNumber(raw: string | null | undefined) {
  return toInternationalPhone(raw);
}
export function buildOrderMessage(
  items: OrderItem[],
  origin = site.url,
  templates: WhatsAppTemplates = DEFAULT_SITE_CONTENT.whatsapp,
) {
  if (!items.length) throw new Error('Add a product before preparing an inquiry.');
  const single = items.length === 1;
  return [
    single ? templates.singleOrderGreeting : templates.orderGreeting,
    '',
    ...items.map(({ product, quantity }, i) => {
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99)
        throw new Error('Quantity must be between 1 and 99.');
      return [
        `${single ? 'Product:' : `${i + 1}.`} ${product.name}${product.sample ? ' [SAMPLE]' : ''}`,
        `   Quantity: ${quantity}`,
        product.sku ? `   SKU: ${product.sku}` : '',
        product.price !== undefined || product.salePrice !== undefined
          ? `   Unit price: ${formatPrice(product.salePrice ?? product.price)}`
          : '',
        `   Product link: ${new URL(`/products/${product.slug}/`, origin).toString()}`,
      ]
        .filter(Boolean)
        .join('\n');
    }),
    '',
    single ? templates.singleOrderClosing : templates.orderClosing,
  ].join('\n');
}
export function generateWhatsAppOrderUrl({
  product,
  quantity,
  items,
  number = site.whatsappNumber,
  origin = site.url,
  templates,
}: {
  product?: OrderItem['product'];
  quantity?: number;
  items?: OrderItem[];
  number?: string | null;
  origin?: string;
  templates?: WhatsAppTemplates;
}) {
  const phone = normalizeWhatsAppNumber(number);
  if (!phone) return null;
  const lines = items ?? (product ? [{ product, quantity: quantity ?? 1 }] : []);
  return `https://wa.me/${phone}?text=${encodeURIComponent(buildOrderMessage(lines, origin, templates))}`;
}
/** The contact-form message a visitor sends on WhatsApp after it is saved. Empty optional fields are left out. */
export function buildContactMessage(input: ContactInput) {
  const details = [
    `Name: ${input.name.trim()}`,
    `Phone: ${input.phone.trim()}`,
    input.email.trim() && `Email: ${input.email.trim()}`,
    input.subject.trim() && `Subject: ${input.subject.trim()}`,
  ].filter(Boolean);
  return [`Hello ${site.name}, I sent this message through your website.`, '', ...details, '', input.message.trim()].join('\n');
}
export function generateWhatsAppContactUrl(
  message = DEFAULT_SITE_CONTENT.whatsapp.contactGreeting,
  number: string | null | undefined = site.whatsappNumber,
) {
  const phone = normalizeWhatsAppNumber(number);
  return phone ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}` : null;
}

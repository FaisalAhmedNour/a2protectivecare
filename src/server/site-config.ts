import { cache } from 'react';
import { normalizeWhatsAppNumber } from '@/lib/whatsapp';
import type { OrderProduct } from '@/types/catalog';
import { getPublicContactInfo, getPublicProducts } from './repository';

/**
 * The business WhatsApp number, resolved per request so it never depends on build-time variables:
 * admin → Contacts → WhatsApp number, then the WHATSAPP_NUMBER server variable, then the
 * NEXT_PUBLIC_WHATSAPP_NUMBER value baked in at build time.
 */
export const getWhatsAppNumber = cache(async () => {
  const contact = await getPublicContactInfo();
  for (const candidate of [contact.whatsappNumber, process.env.WHATSAPP_NUMBER, process.env.NEXT_PUBLIC_WHATSAPP_NUMBER]) {
    const number = normalizeWhatsAppNumber(candidate);
    if (number) return number;
  }
  return null;
});

/** Catalog slice for the order bag. Inline data-URL images are left out to keep every page light. */
export const getOrderCatalog = cache(async (): Promise<OrderProduct[]> =>
  (await getPublicProducts()).map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    sku: p.sku,
    price: p.price,
    salePrice: p.salePrice,
    inStock: p.inStock,
    sample: p.sample,
    image: p.images?.find((src) => src && !src.startsWith('data:')),
  })),
);

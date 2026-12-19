import { NextResponse } from 'next/server';
import { createInquiry, getPublicProducts, upsertCustomer } from '@/server/repository';
import { normalizePhone } from '@/server/validation';
import { clientKey, rateLimit } from '@/server/rate-limit';
import type { InquiryItem } from '@/server/models';

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export async function POST(request: Request) {
  if (rateLimit('inquiry', clientKey(request), 20, 10 * 60 * 1000)) {
    return NextResponse.json({ error: 'Too many inquiries in a short time. Please wait a few minutes.' }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const name = text(body?.name);
  const address = text(body?.address);
  const message = text(body?.message);
  if (!name || !body?.phone || !address || !Array.isArray(body?.items) || !message) {
    return NextResponse.json({ error: 'Name, phone, address, products, and message are required.' }, { status: 400 });
  }
  if (name.length < 2 || name.length > 100) return NextResponse.json({ error: 'Enter a name between 2 and 100 characters.' }, { status: 400 });
  if (address.length < 5 || address.length > 500) return NextResponse.json({ error: 'Enter a delivery address between 5 and 500 characters.' }, { status: 400 });
  if (message.length > 8000 || body.items.length > 50) return NextResponse.json({ error: 'This inquiry is too large.' }, { status: 400 });

  let phone: string;
  try {
    phone = normalizePhone(String(body.phone));
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }

  // Names and prices come from the catalog, never from the browser.
  const catalog = await getPublicProducts();
  const items: InquiryItem[] = [];
  for (const raw of body.items as { productId?: unknown; quantity?: unknown }[]) {
    const product = catalog.find((p) => p.id === raw?.productId);
    const quantity = Number(raw?.quantity);
    if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) continue;
    const unitPrice = product.salePrice ?? product.price;
    items.push({ productId: product.id, name: product.name, quantity, unitPrice, subtotal: unitPrice === undefined ? undefined : unitPrice * quantity });
  }
  if (!items.length) return NextResponse.json({ error: 'None of these products are available any more. Please refresh the page.' }, { status: 400 });

  try {
    const customer = await upsertCustomer({ name, phone, address });
    const inquiry = await createInquiry({ customer, items, whatsappMessage: message });
    return NextResponse.json({ success: true, customerId: customer.id, inquiryId: inquiry.id });
  } catch (error) {
    console.error('[inquiries] Could not save inquiry:', error);
    return NextResponse.json({ error: 'We could not save your inquiry right now. Please try again in a moment.' }, { status: 503 });
  }
}

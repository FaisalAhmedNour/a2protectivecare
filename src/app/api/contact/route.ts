import { NextResponse } from 'next/server';
import { saveContact } from '@/server/repository';
import { validateContact, type ContactInput } from '@/lib/contact';
import { clientKey, rateLimit } from '@/server/rate-limit';

export async function POST(request: Request) {
  if (rateLimit('contact', clientKey(request), 10, 10 * 60 * 1000)) {
    return NextResponse.json({ error: 'Too many messages in a short time. Please wait a few minutes.' }, { status: 429 });
  }
  const raw = (await request.json().catch(() => null)) as Partial<ContactInput> | null;
  if (!raw || typeof raw !== 'object') return NextResponse.json({ error: 'Invalid form data.' }, { status: 400 });
  const field = (key: keyof ContactInput) => (typeof raw[key] === 'string' ? (raw[key] as string).trim() : '');
  const input: ContactInput = { name: field('name'), phone: field('phone'), email: field('email'), subject: field('subject'), message: field('message') };
  const error = validateContact(input);
  if (error) return NextResponse.json({ error }, { status: 400 });
  try {
    const contact = await saveContact(input);
    return NextResponse.json({ success: true, contactId: contact.id });
  } catch (err) {
    console.error('[contact] Could not save message:', err);
    return NextResponse.json({ error: 'We could not save your message right now. Please try again or use WhatsApp.' }, { status: 503 });
  }
}

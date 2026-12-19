import { NextResponse } from 'next/server';
import { loginAdmin } from '@/server/auth';
import { clientKey, rateLimit, resetRateLimit } from '@/server/rate-limit';

const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  const key = clientKey(request);
  const wait = rateLimit('admin-login', key, MAX_ATTEMPTS, WINDOW_MS);
  if (wait) {
    return NextResponse.json(
      { error: `Too many sign-in attempts. Try again in ${Math.ceil(wait / 60)} minute(s).` },
      { status: 429, headers: { 'Retry-After': String(wait) } },
    );
  }
  try {
    const body = await request.json().catch(() => ({}));
    if (!body.email || !body.password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }
    const admin = await loginAdmin(String(body.email), String(body.password));
    if (!admin) {
      return NextResponse.json({ error: 'Invalid administrator credentials.' }, { status: 401 });
    }
    resetRateLimit('admin-login', key);
    return NextResponse.json({ admin: { id: admin.id, email: admin.email, role: admin.role } });
  } catch (error) {
    console.error('Admin login error:', error);
    return NextResponse.json({ error: 'Failed to process login request.' }, { status: 500 });
  }
}

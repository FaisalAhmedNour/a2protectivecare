import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { authenticateAdmin } from './repository';

const COOKIE = 'a2_admin_session';
const isProduction = process.env.NODE_ENV === 'production';

// Example values from .env.example and earlier defaults. They are refused in production.
const EXAMPLE_PASSWORDS = new Set(['change-this-before-running-in-production']);
const EXAMPLE_SECRETS = new Set(['replace-with-a-long-random-secret', 'local-development-only-secret-change-me']);

export class AuthError extends Error {
  constructor(message = 'Unauthorized') {
    super(message);
  }
}

/** Session signing secret. Development falls back to a fixed value; production requires SESSION_SECRET. */
function secret() {
  const value = process.env.SESSION_SECRET || '';
  if (value.length >= 32 && !EXAMPLE_SECRETS.has(value)) return value;
  if (isProduction) {
    throw new Error('SESSION_SECRET must be set to a random value of at least 32 characters.');
  }
  return value || 'local-development-only-secret-change-me';
}

/** Administrator credentials from the environment, or null when production is not configured safely. */
export function adminCredentials() {
  const email = process.env.ADMIN_EMAIL || '';
  const password = process.env.ADMIN_PASSWORD || '';
  if (isProduction) {
    if (!email || !password || EXAMPLE_PASSWORDS.has(password)) {
      console.error('[auth] ADMIN_EMAIL and ADMIN_PASSWORD must be set (and not the example password). Admin sign-in is disabled.');
      return null;
    }
    return { email, password };
  }
  return { email: email || 'admin@example.com', password: password || 'change-this-before-running-in-production' };
}

export function signSession(payload: { id: string; email: string; role: string }) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 1000 * 60 * 60 * 12 })).toString('base64url');
  const signature = createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${signature}`;
}

export function verifySession(token?: string) {
  if (!token) return null;
  const [body, signature] = token.split('.');
  if (!body || !signature) return null;
  try {
    const expected = createHmac('sha256', secret()).update(body).digest('base64url');
    if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as { id: string; email: string; role: string; exp: number };
    return payload.exp > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

export async function getSession() {
  const jar = await cookies();
  return verifySession(jar.get(COOKIE)?.value);
}

export async function requireAdmin() {
  const session = await getSession();
  if (!session || session.role !== 'admin') throw new AuthError();
  return session;
}

export async function loginAdmin(email: string, password: string) {
  const credentials = adminCredentials();
  if (!credentials) return null;
  const admin = await authenticateAdmin(email, password, credentials);
  if (!admin) return null;
  const jar = await cookies();
  jar.set(COOKIE, signSession(admin), { httpOnly: true, sameSite: 'lax', secure: isProduction, maxAge: 60 * 60 * 12, path: '/' });
  return admin;
}

export async function logoutAdmin() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

/** Maps an error thrown inside an admin route to a JSON response body and status. */
export function adminErrorResponse(error: unknown, fallback = 'Request failed.') {
  if (error instanceof AuthError) return { body: { error: 'Your session has expired. Please sign in again.' }, status: 401 };
  return { body: { error: error instanceof Error ? error.message : fallback }, status: 400 };
}

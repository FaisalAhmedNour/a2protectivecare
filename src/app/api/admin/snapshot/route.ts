import { NextResponse } from 'next/server';
import { AuthError, requireAdmin } from '@/server/auth';
import { getAdminSnapshot, usingDatabase } from '@/server/repository';

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json({ ...(await getAdminSnapshot()), database: usingDatabase() });
  } catch (error) {
    if (error instanceof AuthError) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    console.error('[admin] snapshot failed:', error);
    return NextResponse.json({ error: 'The database could not be read. Check the server log.' }, { status: 503 });
  }
}

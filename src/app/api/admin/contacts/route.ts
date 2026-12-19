import { NextResponse } from 'next/server';
import { adminErrorResponse, requireAdmin } from '@/server/auth';
import { deleteResource, getAdminSnapshot, updateContactStatus } from '@/server/repository';

function fail(error: unknown, fallback: string) {
  const { body, status } = adminErrorResponse(error, fallback);
  return NextResponse.json(body, { status });
}

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json({ items: (await getAdminSnapshot()).contacts });
  } catch (error) {
    return fail(error, 'Could not load messages.');
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json();
    if (!body.id || !['new', 'read', 'archived'].includes(body.status)) {
      return NextResponse.json({ error: 'Invalid contact status.' }, { status: 400 });
    }
    return NextResponse.json({ item: await updateContactStatus(String(body.id), body.status) });
  } catch (error) {
    return fail(error, 'Could not update contact.');
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'An id is required.' }, { status: 400 });
    await deleteResource('contacts', id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return fail(error, 'Could not delete message.');
  }
}

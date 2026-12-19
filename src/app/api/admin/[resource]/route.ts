import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { adminErrorResponse, requireAdmin } from '@/server/auth';
import { deleteResource, getAdminSnapshot, saveResource, type AdminResource } from '@/server/repository';

const resources = ['products', 'categories', 'team', 'gallery', 'customers', 'contacts', 'inquiries', 'contactInfo'] as const;
function isResource(value: string): value is AdminResource {
  return (resources as readonly string[]).includes(value);
}

function triggerRevalidation() {
  try {
    revalidatePath('/', 'layout');
  } catch (e) {
    console.warn('Revalidation warning:', e);
  }
}

function fail(error: unknown, fallback: string) {
  const { body, status } = adminErrorResponse(error, fallback);
  return NextResponse.json(body, { status });
}

export async function GET(_request: Request, context: { params: Promise<{ resource: string }> }) {
  try {
    await requireAdmin();
    const { resource } = await context.params;
    if (!isResource(resource)) return NextResponse.json({ error: 'Unknown resource.' }, { status: 404 });
    const snapshot = await getAdminSnapshot();
    if (resource === 'contactInfo') return NextResponse.json({ item: snapshot.contactInfo });
    return NextResponse.json({ items: snapshot[resource] });
  } catch (error) {
    return fail(error, 'Could not load records.');
  }
}

export async function POST(request: Request, context: { params: Promise<{ resource: string }> }) {
  try {
    await requireAdmin();
    const { resource } = await context.params;
    if (!isResource(resource)) return NextResponse.json({ error: 'Unknown resource.' }, { status: 404 });
    const item = await saveResource(resource, await request.json());
    triggerRevalidation();
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return fail(error, 'Could not save resource.');
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ resource: string }> }) {
  try {
    await requireAdmin();
    const { resource } = await context.params;
    if (!isResource(resource)) return NextResponse.json({ error: 'Unknown resource.' }, { status: 404 });
    const body = await request.json();
    const item = await saveResource(resource, body, body.id ? String(body.id) : undefined);
    triggerRevalidation();
    return NextResponse.json({ item });
  } catch (error) {
    return fail(error, 'Could not update resource.');
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ resource: string }> }) {
  try {
    await requireAdmin();
    const { resource } = await context.params;
    if (!isResource(resource)) return NextResponse.json({ error: 'Unknown resource.' }, { status: 404 });
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'An id is required.' }, { status: 400 });
    await deleteResource(resource, id);
    triggerRevalidation();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return fail(error, 'Could not delete resource.');
  }
}

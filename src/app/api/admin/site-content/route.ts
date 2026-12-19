import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { adminErrorResponse, requireAdmin } from '@/server/auth';
import { getSiteContent, saveSiteContent } from '@/server/repository';
import { DEFAULT_SITE_CONTENT } from '@/lib/site-content';

function fail(error: unknown, fallback: string) {
  const { body, status } = adminErrorResponse(error, fallback);
  return NextResponse.json(body, { status });
}

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json({ content: await getSiteContent(), defaults: DEFAULT_SITE_CONTENT });
  } catch (error) {
    return fail(error, 'Could not load site content.');
  }
}

export async function PUT(request: Request) {
  try {
    await requireAdmin();
    const content = await saveSiteContent(await request.json());
    revalidatePath('/', 'layout');
    return NextResponse.json({ content });
  } catch (error) {
    return fail(error, 'Could not save site content.');
  }
}

import { NextResponse } from 'next/server';
import { adminErrorResponse, requireAdmin } from '@/server/auth';
import { saveUpload, type UploadExtension } from '@/server/uploads';

const ALLOWED: Record<string, UploadExtension[]> = {
  image: ['webp', 'png', 'jpg', 'gif', 'svg'],
  icon: ['svg', 'png', 'ico', 'webp'],
  video: ['mp4', 'webm'],
};

/**
 * multipart/form-data: `file` (required), `kind` (image | icon | video) and, for WebP images,
 * optional resized copies named `w<width>` (e.g. w768) produced in the admin's browser.
 */
export async function POST(request: Request) {
  try {
    await requireAdmin();
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof Blob) || !file.size) return NextResponse.json({ error: 'Choose a file to upload.' }, { status: 400 });
    const allowed = ALLOWED[String(form.get('kind') || 'image')] ?? ALLOWED.image;
    const variants = new Map<number, Buffer>();
    for (const [key, value] of form.entries()) {
      const match = /^w(\d{2,4})$/.exec(key);
      if (match && value instanceof Blob) variants.set(Number(match[1]), Buffer.from(await value.arrayBuffer()));
    }
    const saved = await saveUpload(Buffer.from(await file.arrayBuffer()), variants, allowed);
    return NextResponse.json(saved, { status: 201 });
  } catch (error) {
    const { body, status } = adminErrorResponse(error, 'Upload failed.');
    return NextResponse.json(body, { status });
  }
}

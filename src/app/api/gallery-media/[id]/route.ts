import { getSession } from '@/server/auth';
import { getGalleryStoredMedia } from '@/server/repository';
import { mediaResponse } from '@/server/media-response';

export const dynamic = 'force-dynamic';

const SAFE_TYPES = /^(image\/(webp|png|jpeg|gif|svg\+xml|avif)|video\/(mp4|webm))$/;

/** Serves gallery files uploaded by earlier versions, which stored them inside the database. */
async function serve(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const media = await getGalleryStoredMedia(id).catch(() => null);
  if (!media || (!media.visible && !(await getSession()))) return new Response('Not found', { status: 404 });
  return mediaResponse(request, {
    size: media.data.length,
    mime: SAFE_TYPES.test(media.mimeType) ? media.mimeType : 'application/octet-stream',
    cacheControl: 'public, max-age=300',
    body: (start, end) => new Uint8Array(media.data.subarray(start, end + 1)),
  });
}

export const GET = serve;
export const HEAD = serve;

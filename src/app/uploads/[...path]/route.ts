import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { ALL_IMAGE_WIDTHS } from '@/lib/image-widths';
import { resolveUpload } from '@/server/uploads';
import { mediaResponse } from '@/server/media-response';

export const dynamic = 'force-dynamic';

async function serve(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  let found = await resolveUpload(path);
  if (!found && path.length) {
    // The image loader asks for `<name>-<width>.webp`. Uploads saved without resized copies
    // (original logos, or browsers that cannot encode WebP) fall back to the original file.
    const variant = /^(.+)-(\d{2,4})\.webp$/.exec(path[path.length - 1]);
    if (variant && ALL_IMAGE_WIDTHS.includes(Number(variant[2]))) {
      found = await resolveUpload([...path.slice(0, -1), `${variant[1]}.webp`]);
    }
  }
  if (!found) return new Response('Not found', { status: 404 });
  return mediaResponse(request, {
    size: found.size,
    mime: found.mime,
    lastModified: found.mtime,
    // Upload names are random and never reused, so files can be cached for a year.
    cacheControl: 'public, max-age=31536000, immutable',
    body: (start, end) => Readable.toWeb(createReadStream(found.file, { start, end })) as ReadableStream,
  });
}

export const GET = serve;
export const HEAD = serve;

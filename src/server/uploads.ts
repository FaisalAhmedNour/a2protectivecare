import { randomBytes } from 'node:crypto';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ALL_IMAGE_WIDTHS } from '@/lib/image-widths';

/*
 * Admin uploads are written to UPLOAD_DIR (default: <app root>/uploads) and served by
 * src/app/uploads/[...path]/route.ts. The folder lives outside public/ on purpose: the cPanel
 * deploy script replaces public/ on every release but leaves /uploads/ alone.
 */
export function uploadDir() {
  // turbopackIgnore: a runtime folder, not source; without it the whole project is traced into the build.
  return path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), 'uploads'));
}

export const UPLOAD_TYPES = {
  webp: { mime: 'image/webp', maxBytes: 15 * 1024 * 1024 },
  png: { mime: 'image/png', maxBytes: 15 * 1024 * 1024 },
  jpg: { mime: 'image/jpeg', maxBytes: 15 * 1024 * 1024 },
  gif: { mime: 'image/gif', maxBytes: 15 * 1024 * 1024 },
  svg: { mime: 'image/svg+xml', maxBytes: 2 * 1024 * 1024 },
  ico: { mime: 'image/x-icon', maxBytes: 1024 * 1024 },
  mp4: { mime: 'video/mp4', maxBytes: 50 * 1024 * 1024 },
  webm: { mime: 'video/webm', maxBytes: 50 * 1024 * 1024 },
} as const;
export type UploadExtension = keyof typeof UPLOAD_TYPES;

/** Detects the real file type from its first bytes; the browser-supplied type is not trusted. */
export function sniffType(bytes: Buffer): UploadExtension | null {
  const ascii = (start: number, end: number) => bytes.subarray(start, end).toString('latin1');
  if (bytes.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp';
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (bytes.length >= 6 && (ascii(0, 6) === 'GIF87a' || ascii(0, 6) === 'GIF89a')) return 'gif';
  if (bytes.length >= 4 && bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 1 && bytes[3] === 0) return 'ico';
  if (bytes.length >= 12 && ascii(4, 8) === 'ftyp') return 'mp4';
  if (bytes.length >= 4 && bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) return 'webm';
  const head = bytes.subarray(0, 1024).toString('utf8').trimStart().toLowerCase();
  if ((head.startsWith('<?xml') || head.startsWith('<svg') || head.startsWith('<!--')) && head.includes('<svg')) return 'svg';
  return null;
}

/** SVGs are shown as images, but are also reachable directly, so reject anything scriptable. */
function assertSafeSvg(bytes: Buffer) {
  const source = bytes.toString('utf8');
  if (/<script|<foreignobject|\son[a-z]+\s*=|javascript:|<iframe|<embed|<object/i.test(source)) {
    throw new Error('This SVG contains scripts or embedded content and cannot be uploaded. Export it again as a plain SVG or PNG.');
  }
}

const MONTH = () => new Date().toISOString().slice(0, 7);

/**
 * Saves one upload. `variants` (WebP only) are pre-resized copies keyed by width; they are written
 * next to the main file as `<name>-<width>.webp`, which is what the image loader requests.
 */
export async function saveUpload(file: Buffer, variants: Map<number, Buffer>, allowed: UploadExtension[]) {
  const ext = sniffType(file);
  if (!ext || !allowed.includes(ext)) throw new Error('This file type is not supported here.');
  const { maxBytes } = UPLOAD_TYPES[ext];
  if (file.length > maxBytes) throw new Error(`The file is too large. The limit is ${Math.round(maxBytes / 1024 / 1024)} MB.`);
  if (ext === 'svg') assertSafeSvg(file);
  if (variants.size && ext !== 'webp') throw new Error('Resized copies are only accepted for WebP images.');
  for (const [width, buffer] of variants) {
    if (!ALL_IMAGE_WIDTHS.includes(width)) throw new Error(`Unexpected image width ${width}.`);
    if (sniffType(buffer) !== 'webp' || buffer.length > maxBytes) throw new Error('A resized copy is not a valid WebP image.');
  }

  const folder = MONTH();
  const name = randomBytes(9).toString('base64url').toLowerCase().replace(/[^a-z0-9]/g, 'x');
  const dir = path.join(/*turbopackIgnore: true*/ uploadDir(), folder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ dir, `${name}.${ext}`), file, { flag: 'wx' });
  for (const [width, buffer] of variants) {
    await writeFile(path.join(/*turbopackIgnore: true*/ dir, `${name}-${width}.webp`), buffer, { flag: 'wx' });
  }
  return { url: `/uploads/${folder}/${name}.${ext}`, type: UPLOAD_TYPES[ext].mime, size: file.length };
}

/** Resolves /uploads/<segments> to a file inside uploadDir(), or null for anything suspicious. */
export async function resolveUpload(segments: string[]) {
  if (!segments.length || segments.length > 4) return null;
  if (!segments.every((s) => /^[a-z0-9][a-z0-9._-]{0,120}$/i.test(s) && !s.includes('..'))) return null;
  const ext = segments[segments.length - 1].split('.').pop()?.toLowerCase() as UploadExtension;
  if (!ext || !(ext in UPLOAD_TYPES)) return null;
  const root = uploadDir();
  const file = path.resolve(/*turbopackIgnore: true*/ root, ...segments);
  if (!file.startsWith(root + path.sep)) return null;
  try {
    const info = await stat(file);
    if (!info.isFile()) return null;
    return { file, size: info.size, mtime: info.mtime, ext, mime: UPLOAD_TYPES[ext].mime };
  } catch {
    return null;
  }
}

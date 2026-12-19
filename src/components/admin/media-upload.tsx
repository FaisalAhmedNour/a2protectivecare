'use client';
import { useState } from 'react';
import { LoaderCircle, Upload } from 'lucide-react';
import { ALL_IMAGE_WIDTHS } from '@/lib/image-widths';

export type UploadKind = 'image' | 'icon' | 'video';

const RESIZABLE = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_MB: Record<UploadKind, number> = { image: 15, icon: 2, video: 50 };

async function encodeWebp(bitmap: ImageBitmap, width: number) {
  const scale = Math.min(1, width / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));
  // Browsers without WebP encoding return PNG instead; treat that as "cannot resize".
  return blob?.type === 'image/webp' ? blob : null;
}

/** Resized WebP copies at every width the image loader requests, or null if the browser cannot make them. */
async function resizedCopies(file: File) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const main = await encodeWebp(bitmap, 1920);
    if (!main) return null;
    const copies: [number, Blob][] = [];
    for (const width of ALL_IMAGE_WIDTHS) {
      const copy = await encodeWebp(bitmap, width);
      if (!copy) return null;
      copies.push([width, copy]);
    }
    return { main, copies };
  } finally {
    bitmap.close();
  }
}

/**
 * Uploads a file to /api/admin/uploads and returns its public URL.
 * Photos (JPEG/PNG/WebP) are converted to WebP in the browser with responsive copies, unless
 * `original` is set (logos, icons) or the browser cannot encode WebP.
 */
export async function uploadMedia(file: File, kind: UploadKind, original = false) {
  const resizable = kind === 'image' && !original && RESIZABLE.includes(file.type);
  const limit = resizable ? 40 : MAX_MB[kind];
  if (file.size > limit * 1024 * 1024) throw new Error(`The file is too large. The limit is ${limit} MB.`);
  const form = new FormData();
  form.set('kind', kind);
  if (resizable) {
    const resized = await resizedCopies(file).catch(() => null);
    if (resized) {
      form.set('file', resized.main, 'image.webp');
      for (const [width, blob] of resized.copies) form.set(`w${width}`, blob, `w${width}.webp`);
    }
  }
  if (!form.has('file')) {
    if (file.size > MAX_MB[kind] * 1024 * 1024) throw new Error(`The file is too large. The limit is ${MAX_MB[kind]} MB.`);
    form.set('file', file, file.name);
  }
  const response = await fetch('/api/admin/uploads/', { method: 'POST', body: form });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Upload failed.');
  return String(result.url);
}

export function MediaUploadButton({
  kind = 'image',
  original = false,
  accept,
  multiple = false,
  label,
  onUploaded,
}: {
  kind?: UploadKind;
  original?: boolean;
  accept?: string;
  multiple?: boolean;
  label: string;
  onUploaded: (url: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const defaultAccept = kind === 'video' ? 'video/mp4,video/webm' : 'image/*';
  return (
    <div className="admin-upload">
      <label className={`upload-field ${busy ? 'is-busy' : ''}`} style={{ margin: 0 }}>
        {busy ? <LoaderCircle size={17} className="spin" /> : <Upload size={17} />}
        {busy ? 'Uploading…' : label}
        <input
          type="file"
          accept={accept || defaultAccept}
          multiple={multiple}
          disabled={busy}
          onChange={async (event) => {
            const files = Array.from(event.target.files || []);
            event.target.value = '';
            if (!files.length) return;
            setBusy(true);
            setError('');
            try {
              for (const file of files) onUploaded(await uploadMedia(file, kind, original));
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Upload failed.');
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

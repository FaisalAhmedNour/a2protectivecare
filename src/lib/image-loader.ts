'use client';
// Local images under /images and /uploads ship pre-sized WebP variants (`name-<width>.webp`).
// Anything else (SVG, PNG, JPEG, API-served media) is passed through unchanged.
export default function imageLoader({ src, width }: { src: string; width: number }) {
  if (!/^\/(images|uploads)\//.test(src)) return src;
  return src.replace(/\.webp$/, `-${width}.webp`);
}

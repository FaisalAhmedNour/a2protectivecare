'use client';
import Image from 'next/image';
import { useState } from 'react';
import { ImageOff } from 'lucide-react';
export function Media({
  src,
  alt,
  preload = false,
  sizes = '(max-width: 640px) 100vw, 50vw',
  className = '',
}: {
  src: string;
  alt: string;
  /** Preload in <head>; use only for the largest above-the-fold image of a page. */
  preload?: boolean;
  sizes?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const isValid = Boolean(src && typeof src === 'string' && src.trim().length > 0);
  // Only /images and /uploads WebP files have resized variants; everything else is served as-is.
  const isUnoptimized = Boolean(isValid && !/^\/(images|uploads)\/.+\.webp$/.test(src));

  return (
    <div className={`media ${className}`}>
      {!isValid || failed ? (
        <div className="image-fallback">
          <ImageOff aria-hidden="true" />
          <span>Image unavailable</span>
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          preload={preload}
          unoptimized={isUnoptimized}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

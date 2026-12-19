import type { Metadata } from 'next';
import { site } from '@/data/site';
export function pageMetadata(
  title: string,
  description: string,
  path: string,
  options: { siteName?: string; image?: string } = {},
): Metadata {
  const url = new URL(path, site.url).toString();
  const siteName = options.siteName || site.name;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${title} | ${siteName}`,
      description,
      url,
      type: 'website',
      siteName,
      ...(options.image ? { images: [options.image] } : {}),
    },
    twitter: {
      card: options.image ? 'summary_large_image' : 'summary',
      title: `${title} | ${siteName}`,
      description,
      ...(options.image ? { images: [options.image] } : {}),
    },
  };
}

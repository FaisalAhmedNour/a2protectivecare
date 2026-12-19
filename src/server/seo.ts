import { pageMetadata } from '@/lib/seo';
import { getSiteContent } from './repository';

/** pageMetadata plus the admin-managed site title and social share image. */
export async function sitePageMetadata(title: string, description: string, path: string) {
  const { seo, branding } = await getSiteContent();
  return pageMetadata(title, description, path, { siteName: seo.title, image: branding.shareImage || undefined });
}

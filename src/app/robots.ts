import type { MetadataRoute } from 'next';
import { site } from '@/data/site';
import { getSiteContent } from '@/server/repository';
export const dynamic = 'force-dynamic';
export default async function robots(): Promise<MetadataRoute.Robots> {
  const { seo } = await getSiteContent();
  return {
    rules: {
      userAgent: '*',
      ...(seo.indexing ? { allow: '/', disallow: ['/admin/', '/api/'] } : { disallow: '/' }),
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}

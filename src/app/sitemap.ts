import type { MetadataRoute } from 'next';
import { site } from '@/data/site';
import { getPublicCategories, getPublicProducts } from '@/server/repository';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([getPublicProducts(), getPublicCategories()]);
  return [
    '',
    'about/',
    'categories/',
    'products/',
    'team/',
    'gallery/',
    'contact/',
    'privacy/',
    'terms/',
    ...products.map((p) => `products/${p.slug}/`),
    ...categories.map((c) => `categories/${c.slug}/`),
  ].map((path) => ({ url: `${site.url}/${path}` }));
}

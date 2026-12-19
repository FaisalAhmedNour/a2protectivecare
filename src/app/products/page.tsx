import { CatalogBrowser } from '@/components/catalog-browser';
import { PageHeading } from '@/components/page-heading';
import { getPublicCategories, getPublicProducts, getSiteContent } from '@/server/repository';
import { sitePageMetadata } from '@/server/seo';
export const dynamic = 'force-dynamic';
export const generateMetadata = () =>
  sitePageMetadata(
    'Products',
    'Browse the A2 crop care catalog, filter collections, and prepare a product inquiry.',
    '/products/',
  );
export default async function Products() {
  const [productData, categoryData, { pages }] = await Promise.all([
    getPublicProducts(),
    getPublicCategories(),
    getSiteContent(),
  ]);
  return (
    <>
      <PageHeading
        title={pages.productsTitle}
        eyebrow={pages.productsEyebrow}
        breadcrumb="Products"
        description={pages.productsDescription}
      />
      <section className="container page-content">
        <CatalogBrowser productData={productData} categoryData={categoryData} />
      </section>
    </>
  );
}

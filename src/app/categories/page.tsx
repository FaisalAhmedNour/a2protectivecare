import { CategoryCard } from '@/components/catalog-cards';
import { PageHeading } from '@/components/page-heading';
import { ContactCTA } from '@/components/layout/footer';
import { getPublicCategories, getPublicProducts, getSiteContent } from '@/server/repository';
import { sitePageMetadata } from '@/server/seo';

export const dynamic = 'force-dynamic';
export const generateMetadata = () =>
  sitePageMetadata('Categories', 'Explore crop care collections at A2 Protective Agro Care.', '/categories/');

export default async function Categories() {
  const [categoryData, productData, { pages }] = await Promise.all([
    getPublicCategories(),
    getPublicProducts(),
    getSiteContent(),
  ]);

  return (
    <>
      <PageHeading
        title={pages.categoriesTitle}
        eyebrow={pages.categoriesEyebrow}
        breadcrumb="Categories"
        description={pages.categoriesDescription}
      />
      <section className="container page-content">
        {categoryData.length > 0 ? (
          <div className="category-grid category-directory">
            {categoryData.map((c, i) => (
              <CategoryCard
                key={c.id}
                category={c}
                index={i}
                headingLevel={2}
                productData={productData}
              />
            ))}
          </div>
        ) : (
          <div className="empty-catalog" style={{ textAlign: 'center', padding: '60px 20px' }}>
            <p className="muted">No categories currently found.</p>
          </div>
        )}
      </section>
      <ContactCTA />
    </>
  );
}

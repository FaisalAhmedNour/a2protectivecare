import { GalleryViewer } from '@/components/gallery-viewer';
import { PageHeading } from '@/components/page-heading';
import { getPublicGallery, getSiteContent } from '@/server/repository';
import { sitePageMetadata } from '@/server/seo';
export const dynamic = 'force-dynamic';
export const generateMetadata = () =>
  sitePageMetadata('Gallery', 'A visual look at A2 Protective Agro Care.', '/gallery/');
export default async function Gallery() {
  const [gallery, { pages }] = await Promise.all([getPublicGallery(), getSiteContent()]);
  return (
    <>
      <PageHeading
        title={pages.galleryTitle}
        eyebrow={pages.galleryEyebrow}
        breadcrumb="Gallery"
        description={pages.galleryDescription}
      />
      <section className="container page-content">
        <GalleryViewer gallery={gallery} />
      </section>
    </>
  );
}

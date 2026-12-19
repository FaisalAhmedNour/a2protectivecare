import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, ArrowRight, Layers, MessageCircle, ShoppingBag, Check } from 'lucide-react';
import { Media } from '@/components/ui/media';
import { WhatsAppAction } from '@/components/whatsapp-action';
import { CategoryCard, ProductCard } from '@/components/catalog-cards';
import { MultiLine, SectionHeading, Story, Steps, TeamGrid } from '@/components/sections';
import { ContactCTA } from '@/components/layout/footer';
import { pageMetadata } from '@/lib/seo';
import { getPublicCategories, getPublicProducts, getPublicTeam, getSiteContent } from '@/server/repository';
export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> {
  const { seo, branding } = await getSiteContent();
  const meta = pageMetadata(seo.homeTitle || seo.title, seo.description, '/', {
    siteName: seo.title,
    image: branding.shareImage || undefined,
  });
  return seo.homeTitle ? meta : { ...meta, title: { absolute: seo.title } };
}
const TRUST_ICONS = [Layers, ShoppingBag, MessageCircle, Check];
const GALLERY_ARROWS = [ArrowUpRight, ArrowRight];
export default async function Home() {
  const [categoryData, productData, teamData, content] = await Promise.all([
    getPublicCategories(),
    getPublicProducts(),
    getPublicTeam(),
    getSiteContent(),
  ]);
  const { hero, home } = content;
  return (
    <>
      <section className="hero container">
        <div className="hero-copy">
          {hero.eyebrow && (
            <span className="eyebrow">
              <span className="label-line" /> {hero.eyebrow}
            </span>
          )}
          <h1>
            {hero.headline}
            {hero.accent && (
              <>
                <br />
                <span>{hero.accent}</span>
              </>
            )}
          </h1>
          {hero.description && <p>{hero.description}</p>}
          <div className="button-row">
            <Link className="button button-primary" href={hero.primaryHref}>
              {hero.primaryLabel} <ArrowUpRight size={19} />
            </Link>
            <WhatsAppAction className="hero-secondary" />
          </div>
          {hero.footnote && (
            <div className="hero-footnote">
              <span className="tiny-cross">+</span>
              <span>{hero.footnote}</span>
            </div>
          )}
        </div>
        <div className="hero-visual">
          <Media src={hero.image} alt={hero.imageAlt} preload />
          {hero.imageLabel && (
            <span className="hero-image-label">
              {hero.imageLabel} <ArrowUpRight size={18} />
            </span>
          )}
          {(hero.cardTitle || hero.cardText) && (
            <div className="hero-image-card">
              <span className="card-icon">
                <ShoppingBag size={24} strokeWidth={1.5} />
              </span>
              <div>
                {hero.cardTitle && <strong>{hero.cardTitle}</strong>}
                {hero.cardText && <span>{hero.cardText}</span>}
              </div>
            </div>
          )}
          {hero.caption && <span className="hero-concept">{hero.caption}</span>}
        </div>
      </section>
      <section className="trust-strip container" aria-label="Catalog features">
        {home.trust.map((v, i) => {
          const Icon = TRUST_ICONS[i] ?? Check;
          return (
            <div key={i}>
              <Icon strokeWidth={1.4} size={25} />
              <span>
                <strong>{v.title}</strong>
                <small>{v.detail}</small>
              </span>
            </div>
          );
        })}
      </section>
      <section className="container section">
        <SectionHeading
          eyebrow={home.categoriesEyebrow}
          title={home.categoriesTitle}
          href="/categories/"
          label="All categories"
        />
        <div className="category-grid">
          {categoryData.map((c, i) => (
            <CategoryCard key={c.id} category={c} index={i} productData={productData} />
          ))}
        </div>
      </section>
      <section className="featured-section">
        <div className="container section">
          <SectionHeading
            eyebrow={home.featuredEyebrow}
            title={home.featuredTitle}
            href="/products/"
            label="All products"
          />
          {home.featuredNote && <p className="section-note">{home.featuredNote}</p>}
          <div className="product-grid">
            {productData
              .filter((p) => p.featured)
              .map((p) => (
                <ProductCard key={p.id} product={p} categoryData={categoryData} />
              ))}
          </div>
        </div>
      </section>
      <section className="catalog-banner container">
        <div>
          {home.bannerEyebrow && <span className="eyebrow">{home.bannerEyebrow}</span>}
          <h2>
            <MultiLine text={home.bannerTitle} />
          </h2>
        </div>
        <Link href="/products/" className="button button-light">
          {home.bannerButton} <ArrowUpRight size={20} />
        </Link>
        <span className="banner-cross" aria-hidden="true">
          +
        </span>
      </section>
      <Story />
      <Steps />
      <section className="container section">
        <SectionHeading
          eyebrow={home.teamEyebrow}
          title={home.teamTitle}
          href="/team/"
          label="Meet the team"
        />
        {home.teamNote && <p className="section-note">{home.teamNote}</p>}
        <TeamGrid members={teamData} />
      </section>
      <section className="gallery-preview container section">
        <SectionHeading
          eyebrow={home.galleryEyebrow}
          title={home.galleryTitle}
          href="/gallery/"
          label="Explore gallery"
        />
        <div className="gallery-preview-grid">
          {home.galleryImages.map((item, i) => {
            const Arrow = GALLERY_ARROWS[i] ?? ArrowUpRight;
            return (
              <Link href="/gallery/" key={i}>
                <Media src={item.image} alt={item.alt} />
                {item.label && (
                  <span>
                    {item.label} <Arrow size={18} />
                  </span>
                )}
              </Link>
            );
          })}
        </div>
        {home.galleryNote && <p className="small muted">{home.galleryNote}</p>}
      </section>
      <ContactCTA />
    </>
  );
}

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Media } from './ui/media';
export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="breadcrumb">
      <Link href="/">Home</Link>
      {items.map((item, i) => (
        <span key={i} style={{ display: 'contents' }}>
          <ChevronRight size={13} aria-hidden="true" />
          {item.href ? (
            <Link href={item.href}>{item.label}</Link>
          ) : (
            <span aria-current="page">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
export function PageHeading({
  title,
  eyebrow,
  description,
  breadcrumb,
  image,
  imageAlt = '',
}: {
  title: string;
  eyebrow: string;
  description: string;
  /** Breadcrumb label; defaults to the eyebrow. */
  breadcrumb?: string;
  /** Optional image shown beside the heading. */
  image?: string;
  imageAlt?: string;
}) {
  const text = (
    <>
      <Breadcrumb items={[{ label: breadcrumb || eyebrow }]} />
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </>
  );
  if (!image) return <section className="page-hero container">{text}</section>;
  return (
    <section className="page-hero page-hero-with-image container">
      <div>{text}</div>
      <Media src={image} alt={imageAlt} preload sizes="(max-width: 900px) 100vw, 45vw" />
    </section>
  );
}

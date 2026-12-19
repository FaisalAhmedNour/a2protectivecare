import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { site } from '@/data/site';
import { getPublicCategories, getPublicContactInfo, getSiteContent } from '@/server/repository';
import { Logo } from './header';
import { WhatsAppAction } from '../whatsapp-action';

export async function ContactCTA() {
  const { home } = await getSiteContent();
  return (
    <section className="contact-cta container">
      <div>
        {home.ctaEyebrow && <span className="eyebrow">{home.ctaEyebrow}</span>}
        <h2>{home.ctaTitle}</h2>
        {home.ctaDescription && <p>{home.ctaDescription}</p>}
      </div>
      <div className="button-row">
        <WhatsAppAction />
        <Link href="/contact/" className="button button-outline">
          Contact us <ArrowUpRight size={18} />
        </Link>
      </div>
    </section>
  );
}

export async function Footer() {
  const [categories, contact, content] = await Promise.all([
    getPublicCategories(),
    getPublicContactInfo(),
    getSiteContent(),
  ]);
  const details = [contact.email, contact.phone, contact.address || site.address].filter(Boolean);

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo branding={content.branding} />
          {content.footer.description && <p>{content.footer.description}</p>}
          {content.footer.note && <span className="small footer-note">{content.footer.note}</span>}
        </div>
        <div>
          <h2>Explore</h2>
          {['About', 'Products', 'Team', 'Gallery', 'Contact'].map((n) => (
            <Link key={n} href={`/${n.toLowerCase()}/`}>
              {n}
            </Link>
          ))}
        </div>
        <div>
          <h2>Collections</h2>
          {categories.map((c) => (
            <Link key={c.id} href={`/categories/${c.slug}/`}>
              {c.name}
            </Link>
          ))}
        </div>
        <div>
          <h2>Get in touch</h2>
          <p>
            {details.map((line, i) => (
              <span key={line}>
                {i > 0 && <br />}
                {line}
              </span>
            ))}
          </p>
          {content.socials.map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
              {s.label}
            </a>
          ))}
          <WhatsAppAction className="footer-chat" />
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} A2 Protective Agro Care.</span>
        <div>
          <Link href="/privacy/">Privacy policy</Link>
          <Link href="/terms/">Terms of use</Link>
        </div>
        <span>{content.footer.tagline} <a href="https://jaasbd.com" target="_blank" rel="noreferrer">Developed by JAAS BD</a></span>
      </div>
    </footer>
  );
}

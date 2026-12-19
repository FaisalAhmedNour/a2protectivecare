import { MapPin } from 'lucide-react';
import { PageHeading } from '@/components/page-heading';
import { ContactForm } from '@/components/contact-form';
import { WhatsAppAction } from '@/components/whatsapp-action';
import { site } from '@/data/site';
import { getPublicContactInfo, getSiteContent } from '@/server/repository';
import { getWhatsAppNumber } from '@/server/site-config';
import { sitePageMetadata } from '@/server/seo';

export const dynamic = 'force-dynamic';
export const generateMetadata = () =>
  sitePageMetadata(
    'Contact',
    'Get in touch with A2 Protective Agro Care about products, availability, and business inquiries.',
    '/contact/',
  );

export default async function Contact() {
  const [contact, whatsappNumber, { socials }] = await Promise.all([
    getPublicContactInfo(),
    getWhatsAppNumber(),
    getSiteContent(),
  ]);
  const address = contact.address || site.address;

  return (
    <>
      <PageHeading
        title={contact.title || 'Let’s talk about what you need.'}
        eyebrow="Contact"
        description={contact.description || 'A product question, an availability inquiry, or a business conversation. Start here.'}
      />
      <section className="container page-content contact-layout">
        <div className="contact-details">
          <span className="eyebrow">WE’RE GETTING READY TO CONNECT</span>
          <h2>
            Good conversations
            <br />
            start with a hello.
          </h2>
          {contact.introduction && <p className="small muted">{contact.introduction}</p>}
          <dl>
            {address && (
              <>
                <dt>Visit us</dt>
                <dd>{address}</dd>
              </>
            )}
            {contact.phone && (
              <>
                <dt>Call</dt>
                <dd>
                  <a href={`tel:${contact.phone.replace(/[\s()-]/g, '')}`}>{contact.phone}</a>
                </dd>
              </>
            )}
            {whatsappNumber && (
              <>
                <dt>WhatsApp</dt>
                <dd>
                  <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noopener noreferrer">
                    {contact.whatsappNumber || `+${whatsappNumber}`}
                  </a>
                </dd>
              </>
            )}
            {contact.email && (
              <>
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${contact.email}`}>{contact.email}</a>
                </dd>
              </>
            )}
            {contact.hours && (
              <>
                <dt>Business hours</dt>
                <dd>{contact.hours}</dd>
              </>
            )}
            {socials.length > 0 && (
              <>
                <dt>Social</dt>
                <dd>
                  {socials.map((s) => (
                    <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.label}
                    </a>
                  ))}
                </dd>
              </>
            )}
          </dl>
          <WhatsAppAction />
          {contact.mapUrl ? (
            <div
              className="contact-map-wrapper"
              style={{
                marginTop: 24,
                borderRadius: 'var(--radius)',
                overflow: 'hidden',
                border: '1px solid var(--border)',
                background: 'var(--surface)',
              }}
            >
              <iframe
                src={contact.mapUrl}
                width="100%"
                height="240"
                style={{ border: 0, display: 'block' }}
                allowFullScreen={false}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Business Location Map"
              />
            </div>
          ) : (
            <div className="map-placeholder">
              <MapPin size={29} strokeWidth={1.5} />
              <strong>{address || 'Our location will appear here.'}</strong>
              <span>A map will be added once the map embed URL is configured in admin.</span>
            </div>
          )}
        </div>
        <ContactForm />
      </section>
    </>
  );
}

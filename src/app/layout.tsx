import type { Metadata } from 'next';
import { site } from '@/data/site';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { OrderProvider } from '@/components/order-provider';
import { SiteConfigProvider } from '@/components/site-config';
import './globals.css';
import '@fontsource-variable/manrope';
import { WebMCP } from '@/components/webmcp';
import { WhatsAppAction } from '@/components/whatsapp-action';
import { getSiteContent } from '@/server/repository';
import { getOrderCatalog, getWhatsAppNumber } from '@/server/site-config';

// Every page shows admin-managed content (logo, catalog, WhatsApp number), so nothing is prerendered at build time.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { seo, branding } = await getSiteContent();
  return {
    metadataBase: new URL(site.url),
    title: { default: seo.title, template: `%s | ${seo.title}` },
    description: seo.description,
    icons: {
      icon: branding.favicon,
      ...(branding.appleIcon ? { apple: branding.appleIcon } : {}),
    },
    ...(branding.shareImage ? { openGraph: { images: [branding.shareImage] } } : {}),
    robots: seo.indexing ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [content, catalog, whatsappNumber] = await Promise.all([
    getSiteContent(),
    getOrderCatalog(),
    getWhatsAppNumber(),
  ]);
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: `(()=>{try{const m=localStorage.getItem('a2-theme')||'light';document.documentElement.dataset.theme=m}catch{}})()` }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: content.seo.title,
              url: site.url,
            }).replace(/</g, '\\u003c'),
          }}
        />
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SiteConfigProvider value={{ whatsappNumber, whatsapp: content.whatsapp }}>
          <OrderProvider catalog={catalog}>
            <WebMCP />
            <Header branding={content.branding} announcement={content.announcement} />
            <main id="main">{children}</main>
            <Footer />
            <div className="whatsapp-dock">
              <WhatsAppAction
                className="floating-whatsapp"
                ariaLabel="Order on WhatsApp — chat with us"
              >
                <span className="floating-label">Chat with us</span>
                <span className="mobile-floating-label">Order on WhatsApp</span>
              </WhatsAppAction>
            </div>
          </OrderProvider>
        </SiteConfigProvider>
      </body>
    </html>
  );
}

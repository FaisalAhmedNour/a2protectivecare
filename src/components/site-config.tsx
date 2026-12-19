'use client';
import { createContext, useContext, type ReactNode } from 'react';
import { DEFAULT_SITE_CONTENT, type WhatsAppTemplates } from '@/lib/site-content';

type SiteConfig = { whatsappNumber: string | null; whatsapp: WhatsAppTemplates };

const SiteConfigContext = createContext<SiteConfig>({ whatsappNumber: null, whatsapp: DEFAULT_SITE_CONTENT.whatsapp });

/** Runtime settings the browser needs (WhatsApp number and message templates), provided by the root layout. */
export function SiteConfigProvider({ value, children }: { value: SiteConfig; children: ReactNode }) {
  return <SiteConfigContext.Provider value={value}>{children}</SiteConfigContext.Provider>;
}

export function useSiteConfig() {
  return useContext(SiteConfigContext);
}

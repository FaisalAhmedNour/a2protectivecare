// Static site settings. Editable text and images live in src/lib/site-content.ts (admin → Site content);
// contact details live in admin → Contacts.

/** Build-time WhatsApp fallback. The admin contact settings and the runtime WHATSAPP_NUMBER take priority. */
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '';
/** Shop address as printed on the company signboard. */
export const COMPANY_ADDRESS = 'বাওয়ার কুমারজানী, ওয়ার্ড ০৫, মির্জাপুর পৌরসভা, মির্জাপুর, টাঙ্গাইল';
export const site = {
  name: 'A2 Protective Agro Care',
  shortName: 'A2',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://a2-protective-agro-care.well-oak-7339.chatgpt.site',
  whatsappNumber: WHATSAPP_NUMBER,
  contactEndpoint: process.env.NEXT_PUBLIC_CONTACT_ENDPOINT || '/api/contact',
  address: COMPANY_ADDRESS,
};
export const navigation = [
  { label: 'Home', href: '/' },
  { label: 'About', href: '/about/' },
  { label: 'Categories', href: '/categories/' },
  { label: 'Products', href: '/products/' },
  { label: 'Team', href: '/team/' },
  { label: 'Gallery', href: '/gallery/' },
  { label: 'Contact', href: '/contact/' },
];

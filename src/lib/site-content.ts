// Admin-editable site content: defaults, the field schema the admin editor renders,
// and the validation used when content is saved or read back from the database.
// Isomorphic (no server-only imports) so the admin UI can share the same schema.

export const DEFAULT_SITE_CONTENT = {
  branding: {
    logo: '/logo.svg',
    logoAlt: 'A2 Protective Agro Care',
    brandLine1: 'PROTECTIVE',
    brandLine2: 'AGRO CARE',
    favicon: '/icon.svg',
    appleIcon: '/apple-touch-icon.png',
    shareImage: '',
  },
  announcement: {
    enabled: true,
    text: 'A2 Protective Agro Care — a new chapter in care.',
    linkLabel: 'Explore the catalog',
    linkHref: '/products/',
  },
  hero: {
    eyebrow: 'A2 PROTECTIVE AGRO CARE',
    headline: 'Everyday care.',
    accent: 'Closer to you.',
    description:
      'Explore our crop care products. Find what your field needs. Start a conversation on WhatsApp.',
    primaryLabel: 'Explore Products',
    primaryHref: '/products/',
    footnote: 'Browse at your pace. Inquire in one message.',
    image: '/images/hero.webp',
    imageAlt: 'Concept arrangement of unbranded product packaging on a green stone plinth',
    imageLabel: 'THE A2 COLLECTION',
    cardTitle: 'Your list. One conversation.',
    cardText: 'Easy inquiries through WhatsApp',
    caption: 'Concept imagery',
  },
  story: {
    eyebrow: 'MEET A2 PROTECTIVE AGRO CARE',
    title: 'Care starts with a conversation.',
    introduction:
      'A place to explore crop care products, put your questions together, and connect with A2 Protective Agro Care.',
    description:
      'Our full company story is coming soon. In the meantime, take a look around the catalog and get to know the experience.',
    image: '/images/story.webp',
    imageAlt: 'Generated concept of a calm store space, not an actual A2 location',
    caption: 'A vision of care · concept image',
    linkLabel: 'Discover A2',
  },
  home: {
    trust: [
      { title: 'Thoughtfully organized', detail: 'Browse by collection' },
      { title: 'Your personal order list', detail: 'Keep your list in one place' },
      { title: 'Direct conversations', detail: 'Inquire through WhatsApp' },
      { title: 'Clarity before ordering', detail: 'Confirm details before purchase' },
    ],
    categoriesEyebrow: 'FIND YOUR EVERYDAY ESSENTIALS',
    categoriesTitle: 'A collection for every kind of care.',
    featuredEyebrow: 'TAKE A CLOSER LOOK',
    featuredTitle: 'Explore our featured products.',
    featuredNote: 'Prices and availability are confirmed on WhatsApp before you order.',
    bannerEyebrow: 'EXPLORE AT YOUR OWN PACE',
    bannerTitle: 'A little more browsing.\nA little less guesswork.',
    bannerButton: 'Discover the catalog',
    stepsEyebrow: 'WHY CHOOSE THE A2 EXPERIENCE',
    stepsTitle: 'From browsing to a conversation.',
    steps: [
      { title: 'Explore the catalog', text: 'Find a collection and take a closer look at the products.' },
      { title: 'Build your inquiry', text: 'Add items and quantities to your personal order list.' },
      { title: 'Connect on WhatsApp', text: 'Share your list to ask about pricing and availability.' },
    ],
    teamEyebrow: 'THE PEOPLE BEHIND A2',
    teamTitle: 'Let’s put a face to care.',
    teamNote: 'Meet the people behind the brand soon. Team profiles are awaiting confirmation.',
    galleryEyebrow: 'A CLOSER LOOK',
    galleryTitle: 'The world of A2.',
    galleryNote: 'Concept imagery, not actual A2 premises or products.',
    galleryImages: [
      { image: '/images/story.webp', alt: 'Generated store interior concept', label: 'A vision of our space' },
      { image: '/images/hero.webp', alt: 'Generated packaging concept', label: 'The collection, in focus' },
    ],
    ctaEyebrow: 'LET’S TALK',
    ctaTitle: 'A question is a good place to start.',
    ctaDescription: 'Ask about a product, availability, or your next order.',
  },
  about: {
    eyebrow: 'About A2',
    title: 'A closer connection to care.',
    introduction:
      'Introducing A2 Protective Agro Care — a Bangladeshi crop care brand with a place to browse, ask, and connect.',
    heroImage: '',
    heroImageAlt: '',
    storyImage: '/images/story.webp',
    storyImageAlt: 'Generated concept of store shelving, not an actual A2 location',
    storyEyebrow: 'OUR STORY',
    storyTitle: 'Every story starts with people.',
    story: '[COMPANY DESCRIPTION] — Our approved company background and story will be shared here.',
    mission: '[MISSION STATEMENT] — The company’s approved purpose will be shared here.',
    vision: '[VISION STATEMENT] — The company’s long-term direction will be shared here.',
    values: '[COMPANY VALUES] — The principles behind the business will be shared here.',
  },
  pages: {
    productsEyebrow: 'Products',
    productsTitle: 'Find your next essential.',
    productsDescription:
      'Browse the collection, take a closer look, and keep the items you want to ask about together.',
    categoriesEyebrow: 'Categories',
    categoriesTitle: 'Everyday care, thoughtfully arranged.',
    categoriesDescription: 'Start with a collection. Find a product. Put your questions together.',
    teamEyebrow: 'Our team',
    teamTitle: 'The people behind the care.',
    teamDescription:
      'A space for the faces, experience, and stories of the people behind A2 Protective Agro Care.',
    galleryEyebrow: 'Gallery',
    galleryTitle: 'A closer look at our world.',
    galleryDescription: 'A visual introduction to A2. Select an image to explore the details.',
  },
  footer: {
    description: 'Explore. Inquire. Stay connected. Your A2 crop care catalog, all in one place.',
    note: '',
    tagline: 'Care, thoughtfully connected.',
  },
  seo: {
    title: 'A2 Protective Agro Care',
    homeTitle: 'Care, thoughtfully connected',
    description:
      'Explore the A2 Protective Agro Care crop care catalog and prepare an availability inquiry on WhatsApp.',
    indexing: false,
  },
  whatsapp: {
    contactGreeting:
      'Hello, I am interested in ordering from A2 Protective Agro Care. Please help me with product availability.',
    orderGreeting: 'Hello, I would like to place an order:',
    orderClosing: 'Please confirm availability and total price.\n\nThank you.',
    singleOrderGreeting: 'Hello, I am interested in ordering:',
    singleOrderClosing: 'Please confirm availability and delivery details.\n\nThank you.',
  },
  socials: [] as { label: string; url: string }[],
};

export type SiteContent = typeof DEFAULT_SITE_CONTENT;
export type WhatsAppTemplates = SiteContent['whatsapp'];

export type FieldKind = 'text' | 'textarea' | 'image' | 'link' | 'toggle';
export type ContentField = {
  path: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  help?: string;
  /** For image fields: accept attribute and whether to keep the original file (no WebP variants). */
  accept?: string;
  original?: boolean;
};
export type ContentSection = {
  id: string;
  title: string;
  description: string;
  previewHref?: string;
  fields: ContentField[];
};

const text = (path: string, label: string, extra: Partial<ContentField> = {}): ContentField => ({ path, label, kind: 'text', ...extra });
const area = (path: string, label: string, extra: Partial<ContentField> = {}): ContentField => ({ path, label, kind: 'textarea', ...extra });
const image = (path: string, label: string, extra: Partial<ContentField> = {}): ContentField => ({ path, label, kind: 'image', ...extra });
const link = (path: string, label: string, extra: Partial<ContentField> = {}): ContentField => ({ path, label, kind: 'link', ...extra });
const toggle = (path: string, label: string, extra: Partial<ContentField> = {}): ContentField => ({ path, label, kind: 'toggle', ...extra });

export const SITE_CONTENT_SECTIONS: ContentSection[] = [
  {
    id: 'branding',
    title: 'Logo & icons',
    description: 'The logo in the header and footer, the browser tab icon, and the image shown when the site is shared.',
    previewHref: '/',
    fields: [
      image('branding.logo', 'Logo', { required: true, original: true, accept: 'image/svg+xml,image/png,image/webp,image/jpeg', help: 'SVG or PNG with a transparent background works best. Shown about 54 px tall.' }),
      text('branding.logoAlt', 'Logo description (for screen readers)'),
      text('branding.brandLine1', 'Brand text — line 1', { help: 'Shown next to the logo. Leave both lines empty to show the logo alone.' }),
      text('branding.brandLine2', 'Brand text — line 2'),
      image('branding.favicon', 'Favicon (browser tab icon)', { required: true, original: true, accept: 'image/svg+xml,image/png,image/x-icon,image/vnd.microsoft.icon', help: 'Square SVG, PNG (at least 64×64) or ICO. Browsers cache icons, so a change can take a while to appear.' }),
      image('branding.appleIcon', 'Home-screen icon (Apple touch icon)', { original: true, accept: 'image/png', help: 'Square PNG, 180×180.' }),
      image('branding.shareImage', 'Social share image', { help: 'Shown when a link is shared on Facebook, WhatsApp, etc. About 1200×630. Optional.' }),
    ],
  },
  {
    id: 'announcement',
    title: 'Announcement bar',
    description: 'The thin bar above the header on every page.',
    previewHref: '/',
    fields: [
      toggle('announcement.enabled', 'Show the announcement bar'),
      text('announcement.text', 'Announcement text'),
      text('announcement.linkLabel', 'Link label', { help: 'Leave empty to hide the link.' }),
      link('announcement.linkHref', 'Link address'),
    ],
  },
  {
    id: 'hero',
    title: 'Home — hero',
    description: 'The first section of the home page.',
    previewHref: '/',
    fields: [
      text('hero.eyebrow', 'Small heading above the title'),
      text('hero.headline', 'Headline', { required: true }),
      text('hero.accent', 'Second headline line (green)'),
      area('hero.description', 'Description'),
      text('hero.primaryLabel', 'Main button label', { required: true }),
      link('hero.primaryHref', 'Main button link', { required: true }),
      text('hero.footnote', 'Footnote under the buttons'),
      image('hero.image', 'Hero image', { required: true, help: 'Landscape or portrait photo, at least 1440 px wide.' }),
      text('hero.imageAlt', 'Hero image description (for screen readers)'),
      text('hero.imageLabel', 'Label on the image'),
      text('hero.cardTitle', 'Floating card — title'),
      text('hero.cardText', 'Floating card — text'),
      text('hero.caption', 'Small caption under the image', { help: 'Leave empty to hide.' }),
    ],
  },
  {
    id: 'story',
    title: 'Home — Meet A2',
    description: 'The “Meet A2 Protective Agro Care” section on the home page.',
    previewHref: '/',
    fields: [
      text('story.eyebrow', 'Small heading'),
      text('story.title', 'Title', { required: true }),
      area('story.introduction', 'Introduction'),
      area('story.description', 'Description'),
      image('story.image', 'Section image', { required: true }),
      text('story.imageAlt', 'Image description (for screen readers)'),
      text('story.caption', 'Caption on the image', { help: 'Leave empty to hide.' }),
      text('story.linkLabel', 'Link label (goes to the About page)'),
    ],
  },
  {
    id: 'home',
    title: 'Home — other sections',
    description: 'Headings, notes and short texts for the rest of the home page.',
    previewHref: '/',
    fields: [
      ...[0, 1, 2, 3].flatMap((i) => [
        text(`home.trust.${i}.title`, `Feature strip ${i + 1} — title`),
        text(`home.trust.${i}.detail`, `Feature strip ${i + 1} — detail`),
      ]),
      text('home.categoriesEyebrow', 'Categories — small heading'),
      text('home.categoriesTitle', 'Categories — title'),
      text('home.featuredEyebrow', 'Featured products — small heading'),
      text('home.featuredTitle', 'Featured products — title'),
      area('home.featuredNote', 'Featured products — note', { help: 'Leave empty to hide.' }),
      text('home.bannerEyebrow', 'Green banner — small heading'),
      area('home.bannerTitle', 'Green banner — title', { help: 'Press Enter for a line break.' }),
      text('home.bannerButton', 'Green banner — button label'),
      text('home.stepsEyebrow', 'Steps — small heading'),
      text('home.stepsTitle', 'Steps — title'),
      ...[0, 1, 2].flatMap((i) => [
        text(`home.steps.${i}.title`, `Step ${i + 1} — title`),
        area(`home.steps.${i}.text`, `Step ${i + 1} — text`),
      ]),
      text('home.teamEyebrow', 'Team — small heading'),
      text('home.teamTitle', 'Team — title'),
      area('home.teamNote', 'Team — note', { help: 'Leave empty to hide.' }),
      text('home.galleryEyebrow', 'Gallery preview — small heading'),
      text('home.galleryTitle', 'Gallery preview — title'),
      ...[0, 1].flatMap((i) => [
        image(`home.galleryImages.${i}.image`, `Gallery preview image ${i + 1}`, { required: true }),
        text(`home.galleryImages.${i}.alt`, `Gallery preview image ${i + 1} — description`),
        text(`home.galleryImages.${i}.label`, `Gallery preview image ${i + 1} — label`),
      ]),
      area('home.galleryNote', 'Gallery preview — note', { help: 'Leave empty to hide.' }),
      text('home.ctaEyebrow', 'Contact call-to-action — small heading'),
      text('home.ctaTitle', 'Contact call-to-action — title'),
      area('home.ctaDescription', 'Contact call-to-action — text'),
    ],
  },
  {
    id: 'about',
    title: 'About page',
    description: 'The About page hero, story, mission, vision and values.',
    previewHref: '/about/',
    fields: [
      text('about.eyebrow', 'Small heading'),
      text('about.title', 'Title', { required: true }),
      area('about.introduction', 'Introduction'),
      image('about.heroImage', 'Hero image', { help: 'Optional. Shown beside the title. Leave empty for a text-only hero.' }),
      text('about.heroImageAlt', 'Hero image description (for screen readers)'),
      image('about.storyImage', 'Story image', { required: true }),
      text('about.storyImageAlt', 'Story image description (for screen readers)'),
      text('about.storyEyebrow', 'Story — small heading'),
      text('about.storyTitle', 'Story — title'),
      area('about.story', 'Story — text'),
      area('about.mission', 'Our mission'),
      area('about.vision', 'Our vision'),
      area('about.values', 'Our values'),
    ],
  },
  {
    id: 'pages',
    title: 'Page headings',
    description: 'The heading area at the top of the Products, Categories, Team and Gallery pages.',
    previewHref: '/products/',
    fields: (['products', 'categories', 'team', 'gallery'] as const).flatMap((page) => {
      const name = page[0].toUpperCase() + page.slice(1);
      return [
        text(`pages.${page}Eyebrow`, `${name} — small heading`),
        text(`pages.${page}Title`, `${name} — title`, { required: true }),
        area(`pages.${page}Description`, `${name} — description`),
      ];
    }),
  },
  {
    id: 'footer',
    title: 'Footer & social links',
    description: 'Footer texts and the social media links shown in the footer and on the Contact page.',
    previewHref: '/',
    fields: [
      area('footer.description', 'Footer description'),
      text('footer.note', 'Small note under the description', { help: 'Leave empty to hide.' }),
      text('footer.tagline', 'Tagline in the bottom bar'),
    ],
  },
  {
    id: 'seo',
    title: 'Search & sharing',
    description: 'Browser tab titles, the default description search engines show, and search-engine visibility.',
    previewHref: '/',
    fields: [
      text('seo.title', 'Site title', { required: true, help: 'Added after every page title, e.g. “Products | A2 Protective Agro Care”.' }),
      text('seo.homeTitle', 'Home page title'),
      area('seo.description', 'Default description', { required: true }),
      toggle('seo.indexing', 'Allow search engines to index the site', { help: 'Turn on when the content is final. While off, pages are marked “noindex” and robots.txt blocks crawlers.' }),
    ],
  },
  {
    id: 'whatsapp',
    title: 'WhatsApp messages',
    description: 'The text pre-filled in WhatsApp. The WhatsApp number itself is set under Contacts → Business contact information.',
    previewHref: '/products/',
    fields: [
      area('whatsapp.contactGreeting', 'General chat message', { required: true }),
      area('whatsapp.singleOrderGreeting', 'Single product — opening line', { required: true }),
      area('whatsapp.singleOrderClosing', 'Single product — closing', { required: true }),
      area('whatsapp.orderGreeting', 'Order list — opening line', { required: true }),
      area('whatsapp.orderClosing', 'Order list — closing', { required: true }),
    ],
  },
];

export const SITE_CONTENT_FIELDS = SITE_CONTENT_SECTIONS.flatMap((section) => section.fields);

const LIMITS: Record<FieldKind, number> = { text: 200, textarea: 2000, image: 1000, link: 500, toggle: 0 };

export function getPath(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((value, key) => {
    if (value === null || typeof value !== 'object') return undefined;
    return (value as Record<string, unknown>)[key];
  }, source);
}

export function setPath<T>(target: T, path: string, next: unknown): T {
  const keys = path.split('.');
  let cursor = target as Record<string, unknown>;
  keys.slice(0, -1).forEach((key) => {
    cursor = cursor[key] as Record<string, unknown>;
  });
  cursor[keys[keys.length - 1]] = next;
  return target;
}

/** Site path (`/images/x.webp`, `/uploads/...`) or absolute http(s) URL. */
export function isSafeMediaUrl(value: string) {
  if (!value) return true;
  if (/\s/.test(value)) return false;
  if (value.startsWith('/')) return !value.startsWith('//') && !value.includes('..');
  return /^https?:\/\/[^/]/i.test(value);
}

/** Site path, absolute http(s) URL, mailto: or tel: link. */
export function isSafeLink(value: string) {
  if (!value) return true;
  if (/^(mailto|tel):/i.test(value)) return !/\s/.test(value);
  return isSafeMediaUrl(value);
}

function cleanField(field: ContentField, raw: unknown, fallback: unknown, strict: boolean) {
  if (field.kind === 'toggle') {
    if (typeof raw === 'boolean') return raw;
    if (strict && raw !== undefined) throw new Error(`${field.label}: must be on or off.`);
    return fallback;
  }
  if (raw === undefined || raw === null) return fallback;
  if (typeof raw !== 'string') {
    if (strict) throw new Error(`${field.label}: must be text.`);
    return fallback;
  }
  const value = raw.trim();
  if (value.length > LIMITS[field.kind]) {
    if (strict) throw new Error(`${field.label}: keep it under ${LIMITS[field.kind]} characters.`);
    return fallback;
  }
  if (field.kind === 'image' && !isSafeMediaUrl(value)) {
    if (strict) throw new Error(`${field.label}: upload an image, or enter a site path like /images/hero.webp or an https:// address.`);
    return fallback;
  }
  if (field.kind === 'link' && !isSafeLink(value)) {
    if (strict) throw new Error(`${field.label}: enter a site path like /products/ or an https:// address.`);
    return fallback;
  }
  if (!value && field.required) return fallback;
  return value;
}

function cleanSocials(raw: unknown, strict: boolean) {
  if (!Array.isArray(raw)) return [];
  const socials: { label: string; url: string }[] = [];
  for (const item of raw.slice(0, 12)) {
    if (!item || typeof item !== 'object') continue;
    const label = String((item as { label?: unknown }).label ?? '').trim().slice(0, 60);
    const url = String((item as { url?: unknown }).url ?? '').trim();
    if (!label && !url) continue;
    const valid = label && url && url.length <= 500 && /^(https?:\/\/[^/\s]|mailto:|tel:)\S*$/i.test(url);
    if (!valid) {
      if (strict) throw new Error(`Social link “${label || url}”: needs a name and an https:// address.`);
      continue;
    }
    socials.push({ label, url });
  }
  return socials;
}

/**
 * Builds a complete SiteContent from defaults plus whatever `input` provides.
 * Lenient mode (reading stored data) silently falls back to defaults for bad values;
 * strict mode (admin saves) throws a message naming the field.
 */
export function sanitizeSiteContent(input: unknown, { strict = false } = {}): SiteContent {
  const result = structuredClone(DEFAULT_SITE_CONTENT);
  for (const field of SITE_CONTENT_FIELDS) {
    const fallback = getPath(DEFAULT_SITE_CONTENT, field.path);
    setPath(result, field.path, cleanField(field, getPath(input, field.path), fallback, strict));
  }
  result.socials = cleanSocials(getPath(input, 'socials'), strict);
  return result;
}

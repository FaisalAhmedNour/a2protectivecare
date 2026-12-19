import { HeartHandshake, Focus, Leaf } from 'lucide-react';
import { PageHeading } from '@/components/page-heading';
import { Media } from '@/components/ui/media';
import { Steps } from '@/components/sections';
import { ContactCTA } from '@/components/layout/footer';
import { getSiteContent } from '@/server/repository';
import { sitePageMetadata } from '@/server/seo';
export const generateMetadata = () =>
  sitePageMetadata(
    'About A2',
    'Get to know A2 Protective Agro Care and a simpler way to ask about crop care products.',
    '/about/',
  );
// Text still starting with a [PLACEHOLDER] marker is shown in the muted placeholder style.
const placeholderClass = (text: string) => (text.startsWith('[') ? 'placeholder-note' : undefined);
export default async function About() {
  const { about } = await getSiteContent();
  return (
    <>
      <PageHeading
        title={about.title}
        eyebrow={about.eyebrow}
        breadcrumb="About A2"
        description={about.introduction}
        image={about.heroImage || undefined}
        imageAlt={about.heroImageAlt}
      />
      <section className="container content-split page-content">
        <Media src={about.storyImage} alt={about.storyImageAlt} preload={!about.heroImage} />
        <div>
          {about.storyEyebrow && <span className="eyebrow">{about.storyEyebrow}</span>}
          <h2>{about.storyTitle}</h2>
          <p className={placeholderClass(about.story)}>{about.story}</p>
        </div>
      </section>
      <section className="container page-content">
        <div className="values-grid">
          {[
            { icon: Focus, title: 'Our mission', text: about.mission },
            { icon: Leaf, title: 'Our vision', text: about.vision },
            { icon: HeartHandshake, title: 'Our values', text: about.values },
          ]
            .filter((v) => v.text)
            .map((v) => (
              <article className="value-card" key={v.title}>
                <v.icon size={28} strokeWidth={1.4} />
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </article>
            ))}
        </div>
      </section>
      <Steps />
      <ContactCTA />
    </>
  );
}

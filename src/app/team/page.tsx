import { TeamGrid } from '@/components/sections';
import { PageHeading } from '@/components/page-heading';
import { ContactCTA } from '@/components/layout/footer';
import { getPublicTeam, getSiteContent } from '@/server/repository';
import { sitePageMetadata } from '@/server/seo';

export const dynamic = 'force-dynamic';
export const generateMetadata = () =>
  sitePageMetadata('Our team', 'Meet the people behind A2 Protective Agro Care.', '/team/');

export default async function Team() {
  const [teamMembers, { pages }] = await Promise.all([getPublicTeam(), getSiteContent()]);

  return (
    <>
      <PageHeading
        title={pages.teamTitle}
        eyebrow={pages.teamEyebrow}
        breadcrumb="Our team"
        description={pages.teamDescription}
      />
      <section className="container page-content">
        <TeamGrid members={teamMembers} headingLevel={2} />
      </section>
      <ContactCTA />
    </>
  );
}

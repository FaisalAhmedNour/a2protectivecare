import Link from 'next/link';
import { ArrowUpRight, ClipboardList, MessageCircle, ShoppingBag, UserRound } from 'lucide-react';
import type { TeamMember } from '@/types/catalog';
import { team } from '@/data/team';
import { getSiteContent } from '@/server/repository';
import { Media } from './ui/media';
export function SectionHeading({
  eyebrow,
  title,
  href,
  label = 'View all',
}: {
  eyebrow: string;
  title: string;
  href?: string;
  label?: string;
}) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>
          <MultiLine text={title} />
        </h2>
      </div>
      {href && (
        <Link className="text-link" href={href}>
          {label}
          <ArrowUpRight size={18} />
        </Link>
      )}
    </div>
  );
}
/** Renders line breaks typed in the admin as <br />. */
export function MultiLine({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <>
      {lines.map((line, i) => (
        <span key={i}>
          {i > 0 && <br />}
          {line}
        </span>
      ))}
    </>
  );
}
export async function Story() {
  const { story } = await getSiteContent();
  return (
    <section className="story container section">
      <div className="story-image">
        <Media src={story.image} alt={story.imageAlt} />
        {story.caption && <span className="image-caption">{story.caption}</span>}
      </div>
      <div className="story-copy">
        {story.eyebrow && <span className="eyebrow">{story.eyebrow}</span>}
        <h2>{story.title}</h2>
        {story.introduction && <p>{story.introduction}</p>}
        {story.description && <p className="muted">{story.description}</p>}
        {story.linkLabel && (
          <Link className="text-link" href="/about/">
            {story.linkLabel} <ArrowUpRight size={18} />
          </Link>
        )}
      </div>
    </section>
  );
}
const STEP_ICONS = [ClipboardList, ShoppingBag, MessageCircle];
export async function Steps() {
  const { home } = await getSiteContent();
  return (
    <section className="steps-section">
      <div className="container section">
        <SectionHeading eyebrow={home.stepsEyebrow} title={home.stepsTitle} />
        <div className="steps-grid">
          {home.steps.map((s, i) => {
            const Icon = STEP_ICONS[i] ?? ClipboardList;
            return (
              <div key={i} className="step">
                <div className="step-top">
                  <Icon size={27} strokeWidth={1.4} />
                  <span>0{i + 1}</span>
                </div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
export function TeamGrid({
  members,
  headingLevel = 3,
}: {
  members?: TeamMember[];
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const list = members && members.length > 0 ? members : team;
  return (
    <div className="team-grid">
      {list.map((m, i) => (
        <article key={m.id || i} className="team-card">
          <div className={`team-photo team-photo-${i % 3}`}>
            {m.photo ? (
              <Media src={m.photo} alt={m.name} sizes="(max-width: 700px) 100vw, 33vw" />
            ) : (
              <>
                <UserRound size={80} strokeWidth={0.8} />
                <span>PHOTO TO BE ADDED</span>
              </>
            )}
          </div>
          <Heading>{m.name}</Heading>
          <span className="small muted">{m.designation}</span>
          <p>{m.bio}</p>
          {!!m.social?.length && (
            <div className="team-socials">
              {m.social.map((s) => (
                <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
              ))}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

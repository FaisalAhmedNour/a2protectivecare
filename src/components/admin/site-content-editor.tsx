'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, LoaderCircle, Plus, RotateCcw, Save, Trash2, Undo2 } from 'lucide-react';
import { MediaUploadButton } from '@/components/admin/media-upload';
import {
  DEFAULT_SITE_CONTENT,
  SITE_CONTENT_SECTIONS,
  getPath,
  isSafeLink,
  isSafeMediaUrl,
  setPath,
  type ContentField,
  type SiteContent,
} from '@/lib/site-content';

const ENDPOINT = '/api/admin/site-content/';
const MAX_SOCIALS = 12;

/** Admin editor for logo, icons, home/about page texts and images, footer, SEO and WhatsApp texts. */
export function SiteContentEditor({ setNotice }: { setNotice: (message: string) => void }) {
  const [content, setContent] = useState<SiteContent | null>(null);
  const [savedJson, setSavedJson] = useState('');
  const [sectionId, setSectionId] = useState(SITE_CONTENT_SECTIONS[0].id);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(ENDPOINT, { cache: 'no-store' })
      .then(async (response) => {
        const json = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(json.error || 'Could not load site content.');
        return json as { content: SiteContent };
      })
      .then((json) => {
        if (cancelled) return;
        setContent(json.content);
        setSavedJson(JSON.stringify(json.content));
      })
      .catch((err: Error) => {
        if (!cancelled) setLoadError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const dirty = content !== null && JSON.stringify(content) !== savedJson;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (loadError) {
    return (
      <p className="admin-error" role="alert">
        {loadError}
      </p>
    );
  }
  if (!content) {
    return (
      <p className="admin-helper">
        <LoaderCircle size={15} className="spin" /> Loading site content…
      </p>
    );
  }

  const section = SITE_CONTENT_SECTIONS.find((s) => s.id === sectionId) ?? SITE_CONTENT_SECTIONS[0];
  const update = (path: string, next: unknown) =>
    setContent((current) => (current ? setPath(structuredClone(current), path, next) : current));

  async function save() {
    if (!content) return;
    setSaving(true);
    setError('');
    try {
      const response = await fetch(ENDPOINT, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(content),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(json.error || 'Could not save site content.');
        return;
      }
      setContent(json.content);
      setSavedJson(JSON.stringify(json.content));
      setNotice('Site content saved. The changes are live.');
    } catch {
      setError('Network error. Could not save site content.');
    } finally {
      setSaving(false);
    }
  }

  function resetSection() {
    if (!confirm(`Restore the default texts and images for “${section.title}”? Nothing is saved until you press Save.`)) return;
    setContent((current) => {
      if (!current) return current;
      const next = structuredClone(current);
      for (const field of section.fields) setPath(next, field.path, structuredClone(getPath(DEFAULT_SITE_CONTENT, field.path)));
      return next;
    });
  }

  return (
    <div className="site-content-editor">
      <p className="admin-helper site-content-intro">
        Change the logo, icons, and the texts and images on the home and About pages. Edits apply to
        the whole site after you press <strong>Save</strong>.
      </p>

      <div className="admin-filter-pills" role="tablist" aria-label="Site content sections">
        {SITE_CONTENT_SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={s.id === section.id}
            className={`admin-filter-pill ${s.id === section.id ? 'active' : ''}`}
            onClick={() => setSectionId(s.id)}
          >
            {s.title}
          </button>
        ))}
      </div>

      <section className="admin-card-container" aria-labelledby="site-content-section-title">
        <div className="admin-card-header">
          <div>
            <h3 id="site-content-section-title">{section.title}</h3>
            <p className="admin-helper">{section.description}</p>
          </div>
          <div className="site-content-section-actions">
            {section.previewHref && (
              <a className="button button-outline" href={section.previewHref} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={15} /> View on site
              </a>
            )}
            <button type="button" className="button button-outline" onClick={resetSection}>
              <RotateCcw size={15} /> Use defaults
            </button>
          </div>
        </div>

        <div className="admin-fields">
          {section.fields.map((field) => (
            <ContentFieldInput
              key={field.path}
              field={field}
              value={getPath(content, field.path)}
              onChange={(next) => update(field.path, next)}
            />
          ))}
          {section.id === 'footer' && (
            <SocialsEditor socials={content.socials} onChange={(next) => update('socials', next)} />
          )}
        </div>
      </section>

      <div className={`site-content-savebar ${dirty ? 'is-dirty' : ''}`}>
        <span>{dirty ? 'You have unsaved changes.' : 'All changes saved.'}</span>
        {error && (
          <span className="admin-error" role="alert">
            {error}
          </span>
        )}
        <div className="site-content-section-actions">
          <button
            type="button"
            className="button button-outline"
            disabled={!dirty || saving}
            onClick={() => {
              setContent(JSON.parse(savedJson));
              setError('');
            }}
          >
            <Undo2 size={15} /> Discard
          </button>
          <button type="button" className="button button-primary" disabled={!dirty || saving} onClick={save}>
            {saving ? <LoaderCircle size={16} className="spin" /> : <Save size={16} />} Save
          </button>
        </div>
      </div>
    </div>
  );
}

function ContentFieldInput({
  field,
  value,
  onChange,
}: {
  field: ContentField;
  value: unknown;
  onChange: (next: unknown) => void;
}) {
  const label = `${field.label}${field.required ? ' *' : ''}`;
  const help = field.help ? <span className="admin-helper">{field.help}</span> : null;

  if (field.kind === 'toggle') {
    return (
      <div className="admin-checkbox-group">
        <label className="admin-checkbox-label">
          <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} />
          {field.label}
        </label>
        {help}
      </div>
    );
  }

  const text = typeof value === 'string' ? value : '';

  if (field.kind === 'image') {
    const invalid = text && !isSafeMediaUrl(text.trim());
    const kind = field.accept?.includes('icon') ? 'icon' : 'image';
    return (
      <div className="admin-fieldset site-content-image">
        <div className="site-content-image-preview">
          {text && !invalid ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={text} alt="" />
          ) : (
            <span>No image</span>
          )}
        </div>
        <div className="site-content-image-fields">
          <strong>{label}</strong>
          {help}
          <MediaUploadButton
            kind={kind}
            original={field.original}
            accept={field.accept}
            label="Upload from device"
            onUploaded={onChange}
          />
          <label>
            Or image address
            <input
              type="text"
              value={text}
              placeholder="/images/hero.webp or https://…"
              onChange={(e) => onChange(e.target.value)}
              aria-invalid={invalid ? true : undefined}
            />
          </label>
          {invalid && <span className="admin-error">Use an uploaded image, a site path like /images/hero.webp, or an https:// address.</span>}
          {!field.required && text && (
            <button type="button" className="button button-outline site-content-remove" onClick={() => onChange('')}>
              <Trash2 size={14} /> Remove image
            </button>
          )}
        </div>
      </div>
    );
  }

  if (field.kind === 'textarea') {
    return (
      <label>
        {label}
        <textarea rows={3} maxLength={2000} value={text} required={field.required} onChange={(e) => onChange(e.target.value)} />
        {help}
      </label>
    );
  }

  const invalid = field.kind === 'link' && text && !isSafeLink(text.trim());
  return (
    <label>
      {label}
      <input
        type="text"
        maxLength={field.kind === 'link' ? 500 : 200}
        value={text}
        required={field.required}
        placeholder={field.kind === 'link' ? '/products/ or https://…' : undefined}
        aria-invalid={invalid ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {help}
      {invalid && <span className="admin-error">Use a site path like /products/ or an https:// address.</span>}
    </label>
  );
}

function SocialsEditor({
  socials,
  onChange,
}: {
  socials: SiteContent['socials'];
  onChange: (next: SiteContent['socials']) => void;
}) {
  const set = (index: number, key: 'label' | 'url', next: string) =>
    onChange(socials.map((item, i) => (i === index ? { ...item, [key]: next } : item)));
  return (
    <div className="admin-fieldset">
      <div className="admin-fieldset-head">
        <div>
          <span className="eyebrow">Social media</span>
          <h4>Social links ({socials.length})</h4>
        </div>
        <button
          type="button"
          className="button button-outline"
          disabled={socials.length >= MAX_SOCIALS}
          onClick={() => onChange([...socials, { label: '', url: '' }])}
        >
          <Plus size={15} /> Add link
        </button>
      </div>
      <span className="admin-helper">
        Shown in the footer and on the Contact page, for example “Facebook” and https://facebook.com/yourpage.
      </span>
      {socials.length ? (
        <div className="admin-dynamic-list">
          {socials.map((item, index) => (
            <div key={index} className="admin-spec-row">
              <input
                type="text"
                aria-label={`Link ${index + 1} name`}
                placeholder="Facebook"
                maxLength={60}
                value={item.label}
                onChange={(e) => set(index, 'label', e.target.value)}
              />
              <input
                type="url"
                aria-label={`Link ${index + 1} address`}
                placeholder="https://facebook.com/…"
                maxLength={500}
                value={item.url}
                onChange={(e) => set(index, 'url', e.target.value)}
              />
              <button
                type="button"
                className="icon-button danger"
                aria-label={`Remove link ${index + 1}`}
                onClick={() => onChange(socials.filter((_, i) => i !== index))}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="small muted" style={{ margin: 0 }}>
          No social links yet.
        </p>
      )}
    </div>
  );
}

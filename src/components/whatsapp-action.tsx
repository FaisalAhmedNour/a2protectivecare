'use client';
import { useState } from 'react';
import { MessageCircle, Copy, Check } from 'lucide-react';
import {
  generateWhatsAppOrderUrl,
  generateWhatsAppContactUrl,
  buildOrderMessage,
} from '@/lib/whatsapp';
import type { Product } from '@/types/catalog';
import { Dialog } from '@/components/ui/dialog';
import { useSiteConfig } from './site-config';
import { CustomerFields, saveInquiry } from './order-provider';
export function WhatsAppAction({
  items,
  children = 'Order on WhatsApp',
  className = 'button button-primary',
  ariaLabel,
}: {
  items?: { product: Product; quantity: number }[];
  children?: React.ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  const { whatsappNumber, whatsapp } = useSiteConfig();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const url = items
    ? generateWhatsAppOrderUrl({ items, number: whatsappNumber, templates: whatsapp })
    : generateWhatsAppContactUrl(whatsapp.contactGreeting, whatsappNumber);
  const message = items?.length ? buildOrderMessage(items, undefined, whatsapp) : whatsapp.contactGreeting;
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!items?.length || !url) return;
    setSaving(true);
    setError('');
    try {
      await saveInquiry(event.currentTarget, items, message);
      setDetailsOpen(false);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your inquiry. Please try again.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      {url && !items?.length ? (
        <a
          className={className}
          aria-label={ariaLabel}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={18} />
          {children}
        </a>
      ) : url && items?.length ? (
        <button className={className} aria-label={ariaLabel} onClick={() => setDetailsOpen(true)}><MessageCircle size={18} />{children}</button>
      ) : (
        <button className={className} aria-label={ariaLabel} onClick={() => setOpen(true)}>
          <MessageCircle size={18} />
          {children}
        </button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title="WhatsApp contact coming soon">
        <p>
          The company’s WhatsApp number has not been added yet. Your inquiry is ready to copy; it
          has not been sent.
        </p>
        <textarea
          className="message-preview"
          aria-label="Prepared inquiry"
          value={message}
          readOnly
          rows={8}
        />
        <button
          className="button button-primary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(message);
              setCopied(true);
              setError('');
            } catch {
              setError('Copy unavailable. Select the message above and copy it manually.');
            }
          }}
        >
          {copied ? <Check size={18} /> : <Copy size={18} />} {copied ? 'Copied' : 'Copy inquiry'}
        </button>
        <p role="status" className="small">
          {error || (copied ? 'Your inquiry was copied.' : '')}
        </p>
      </Dialog>
      <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} title="Your delivery details">
        <p className="small muted">Save your details with this inquiry before WhatsApp opens.</p>
        <CustomerFields error={error} saving={saving} onSubmit={submit} />
      </Dialog>
    </>
  );
}

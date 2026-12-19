'use client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { ShoppingBag, Minus, Plus, Trash2, LoaderCircle, ArrowUpRight } from 'lucide-react';
import { sanitizeOrder } from '@/lib/order';
import {
  getOrderSnapshot,
  getServerOrderSnapshot,
  setOrder,
  subscribeOrder,
} from '@/lib/order-store';
import type { OrderLine, OrderProduct } from '@/types/catalog';
import { Dialog } from './ui/dialog';
import { Media } from './ui/media';
import { buildOrderMessage, generateWhatsAppOrderUrl } from '@/lib/whatsapp';
import { formatPrice } from '@/lib/utils';
import { useSiteConfig } from './site-config';
type OrderContextType = {
  lines: OrderLine[];
  catalog: OrderProduct[];
  add: (id: string, quantity?: number) => void;
  show: () => void;
};
const OrderContext = createContext<OrderContextType | null>(null);
export function useOrder() {
  const ctx = useContext(OrderContext);
  if (!ctx) throw Error('Order provider missing');
  return ctx;
}

/** Saves the customer and inquiry on the server before WhatsApp opens. Prices are set server-side. */
export async function saveInquiry(form: HTMLFormElement, items: { product: OrderProduct | { id: string }; quantity: number }[], message: string) {
  const data = new FormData(form);
  const value = (key: string) => String(data.get(key) || '').trim();
  const response = await fetch('/api/inquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: value('name'),
      phone: value('phone'),
      address: value('address'),
      items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
      message,
    }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Could not save your inquiry.');
}

export function OrderProvider({ children, catalog }: { children: ReactNode; catalog: OrderProduct[] }) {
  const { lines: storedLines, storageError } = useSyncExternalStore(
    subscribeOrder,
    getOrderSnapshot,
    getServerOrderSnapshot,
  );
  const { whatsappNumber, whatsapp } = useSiteConfig();
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [customerOpen, setCustomerOpen] = useState(false);
  const [savingInquiry, setSavingInquiry] = useState(false);
  const [inquiryError, setInquiryError] = useState('');
  const byId = useMemo(() => new Map(catalog.map((p) => [p.id, p])), [catalog]);
  const isKnown = useCallback((id: string) => byId.has(id), [byId]);
  // Lines for products that were removed from the catalog are ignored.
  const lines = useMemo(() => storedLines.filter((l) => byId.has(l.productId)), [storedLines, byId]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);
  const add = useCallback(
    (id: string, quantity = 1) => {
      const product = byId.get(id);
      if (!product || product.inStock === false || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return;
      setOrder((current) => sanitizeOrder([...current, { productId: id, quantity }], isKnown));
      setNotice(`${product.name} added to your order`);
    },
    [byId, isKnown],
  );
  const update = (id: string, quantity: number) =>
    setOrder((current) =>
      quantity < 1
        ? sanitizeOrder(current.filter((l) => l.productId !== id), isKnown)
        : sanitizeOrder(current.map((l) => (l.productId === id ? { ...l, quantity } : l)), isKnown),
    );
  const items = lines.flatMap((l) => {
    const product = byId.get(l.productId);
    return product ? [{ product, quantity: l.quantity }] : [];
  });
  const total = items.reduce((sum, item) => sum + (item.product.salePrice ?? item.product.price ?? 0) * item.quantity, 0);
  const hasPrices = items.every((item) => item.product.salePrice !== undefined || item.product.price !== undefined);
  async function submitInquiry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingInquiry(true);
    setInquiryError('');
    try {
      await saveInquiry(event.currentTarget, items, buildOrderMessage(items, undefined, whatsapp));
      const url = generateWhatsAppOrderUrl({ items, number: whatsappNumber, templates: whatsapp });
      setCustomerOpen(false);
      setOpen(false);
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
      else setNotice('Inquiry saved. We will contact you shortly.');
    } catch (error) {
      setInquiryError(error instanceof Error ? error.message : 'Could not save your inquiry.');
    } finally {
      setSavingInquiry(false);
    }
  }
  return (
    <OrderContext.Provider value={{ lines, catalog, add, show: () => setOpen(true) }}>
      {children}
      <div aria-live="polite" className={`toast ${notice ? 'visible' : ''}`}>
        {notice}
        <button onClick={() => setOpen(true)}>View order</button>
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} title="Your order list">
        {!items.length ? (
          <div className="empty-state">
            <ShoppingBag size={40} />
            <h3>A little room for your essentials.</h3>
            <p>Add products as you browse. Send them together in one WhatsApp inquiry.</p>
            <button className="button button-primary" onClick={() => setOpen(false)}>
              Continue browsing
            </button>
          </div>
        ) : (
          <>
            <p className="small muted">
              An inquiry, not a checkout. Price and availability are confirmed separately.
            </p>
            <ul className="order-list">
              {items.map(({ product, quantity }) => (
                <li key={product.id}>
                  <Media src={product.image || '/images/medicine.webp'} alt={product.name} sizes="96px" />
                  <div>
                    <h3>{product.name}</h3>
                    <span className="small muted">
                      {product.sample ? 'Sample product' : 'Availability on inquiry'}
                    </span>
                    <div className="quantity small-quantity">
                      <button
                        aria-label={`Decrease ${product.name}`}
                        onClick={() => update(product.id, quantity - 1)}
                      >
                        <Minus size={15} />
                      </button>
                      <span>{quantity}</span>
                      <button
                        disabled={quantity >= 99}
                        aria-label={`Increase ${product.name}`}
                        onClick={() => update(product.id, quantity + 1)}
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                  </div>
                  <button
                    className="icon-button"
                    aria-label={`Remove ${product.name}`}
                    onClick={() => update(product.id, 0)}
                  >
                    <Trash2 size={18} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="order-summary">
              <span>{items.reduce((n, l) => n + l.quantity, 0)} items</span>
              <strong>{hasPrices ? formatPrice(total) : 'Price on inquiry'}</strong>
            </div>
            <button className="button button-primary" onClick={() => { setOpen(false); setCustomerOpen(true); }}><ArrowUpRight size={18} /> Continue to WhatsApp</button>
            <button className="text-button clear-order" onClick={() => setOrder([])}>
              Clear order
            </button>
          </>
        )}
        {storageError && (
          <p role="status">
            Your browser could not save this order. It will last only for this visit.
          </p>
        )}
      </Dialog>
      <Dialog open={customerOpen} onClose={() => setCustomerOpen(false)} title="Your delivery details">
        <p className="small muted">We save these details with your inquiry so the team can follow up. WhatsApp opens after the inquiry is saved.</p>
        <CustomerFields error={inquiryError} saving={savingInquiry} onSubmit={submitInquiry} />
      </Dialog>
    </OrderContext.Provider>
  );
}

export function CustomerFields({ error, saving, onSubmit }: { error: string; saving: boolean; onSubmit: (event: React.FormEvent<HTMLFormElement>) => void }) {
  return (
    <form className="customer-form" onSubmit={onSubmit}>
      <label>Your name<input name="name" required minLength={2} maxLength={100} autoComplete="name" /></label>
      <label>Phone number<input name="phone" required type="tel" minLength={7} maxLength={20} autoComplete="tel" /></label>
      <label>Delivery address<textarea name="address" required minLength={5} maxLength={500} rows={3} autoComplete="street-address" /></label>
      {error && <p className="form-message error" role="alert">{error}</p>}
      <button className="button button-primary" disabled={saving}>{saving ? <><LoaderCircle size={18} /> Saving inquiry…</> : <>Save and open WhatsApp <ArrowUpRight size={18} /></>}</button>
    </form>
  );
}

export function AddToOrder({
  productId,
  quantity = 1,
  compact = false,
  disabled = false,
}: {
  productId: string;
  quantity?: number;
  compact?: boolean;
  disabled?: boolean;
}) {
  const { add, catalog } = useOrder();
  const name = catalog.find((p) => p.id === productId)?.name ?? 'product';
  return (
    <button
      disabled={disabled}
      className={compact ? 'add-button' : 'button button-primary'}
      onClick={() => add(productId, quantity)}
      aria-label={compact ? `Add ${name} to order` : undefined}
    >
      <Plus size={18} />
      {!compact && 'Add to order'}
    </button>
  );
}

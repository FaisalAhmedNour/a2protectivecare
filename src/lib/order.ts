import type { OrderLine } from '@/types/catalog';
export const ORDER_KEY = 'a2-order-v1';
/**
 * Cleans order lines read from storage or built in the UI: drops malformed entries, merges
 * duplicates and caps quantities at 99. `isKnown` drops products that are no longer in the catalog.
 */
export function sanitizeOrder(input: unknown, isKnown: (productId: string) => boolean = () => true): OrderLine[] {
  if (!Array.isArray(input)) return [];
  const result = new Map<string, number>();
  for (const item of input) {
    if (
      typeof item !== 'object' ||
      !item ||
      typeof item.productId !== 'string' ||
      !item.productId ||
      item.productId.length > 100 ||
      !isKnown(item.productId) ||
      typeof item.quantity !== 'number' ||
      !Number.isFinite(item.quantity) ||
      item.quantity < 1
    )
      continue;
    result.set(
      item.productId,
      Math.min(99, (result.get(item.productId) ?? 0) + Math.floor(item.quantity)),
    );
  }
  return [...result].slice(0, 100).map(([productId, quantity]) => ({ productId, quantity }));
}

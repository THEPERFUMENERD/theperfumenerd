type ProductTimestamp = Date | number | string | { toMillis?: () => number; toDate?: () => Date } | null | undefined;
type TimestampedProduct = { createdAt?: ProductTimestamp; updatedAt?: ProductTimestamp };

function timestampMilliseconds(value: ProductTimestamp): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (value && typeof value === 'object') {
    if (typeof value.toMillis === 'function') return value.toMillis();
    if (typeof value.toDate === 'function') return value.toDate().getTime();
  }
  return 0;
}

export function sortProductsNewestFirst<T extends TimestampedProduct>(products: readonly T[]): T[] {
  return products
    .map((product, index) => ({ product, index, addedAt: timestampMilliseconds(product.createdAt ?? product.updatedAt) }))
    .sort((left, right) => right.addedAt - left.addedAt || left.index - right.index)
    .map(({ product }) => product);
}
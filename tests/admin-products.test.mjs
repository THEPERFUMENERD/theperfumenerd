import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sortProductsNewestFirst } from '../src/admin-products.ts';

test('sorts products by creation time and uses update time for legacy records', () => {
  const products = [
    { id: 'legacy', updatedAt: new Date('2026-03-01T00:00:00Z') },
    { id: 'older', createdAt: { toMillis: () => 1_000 } },
    { id: 'newest', createdAt: new Date('2026-12-01T00:00:00Z') },
    { id: 'same-time', createdAt: new Date('2026-12-01T00:00:00Z') },
  ];

  assert.deepEqual(sortProductsNewestFirst(products).map((product) => product.id), [
    'newest', 'same-time', 'legacy', 'older',
  ]);
});
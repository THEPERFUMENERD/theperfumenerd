import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findDuplicateProduct, generateProductId, getFragranceCategories, getFragranceFamilies, getProductType, isPerfumeProduct, optimizedCloudinaryImage, optimizedProductImage } from '../src/catalog.ts';

test('legacy fragrances retain their single category', () => {
  assert.deepEqual(getFragranceCategories({ category: 'Men' }), ['Men']);
});

test('multi-category fragrances appear in each selected category without duplicates', () => {
  const categories = getFragranceCategories({
    category: 'Men',
    categories: ['Men', 'Unisex', 'Men'],
  });

  assert.deepEqual(categories, ['Men', 'Unisex']);
  assert.equal(categories.includes('Men'), true);
  assert.equal(categories.includes('Unisex'), true);
  assert.equal(categories.includes('Women'), false);
});

test('an empty category list falls back to the legacy primary category', () => {
  assert.deepEqual(getFragranceCategories({ category: 'Women', categories: [] }), ['Women']);
});

test('legacy single fragrance families and selected multiple families normalize consistently', () => {
  assert.deepEqual(getFragranceFamilies({ family: 'Woody' }), ['Woody']);
  assert.deepEqual(getFragranceFamilies({ family: 'Sweet, Fresh', families: ['Sweet', 'Fresh', 'Sweet'] }), ['Sweet', 'Fresh']);
  assert.deepEqual(getFragranceFamilies({ family: 'Amber' }), []);
});

test('legacy products remain perfumes and new product types are returned consistently', () => {
  assert.equal(getProductType({}), 'Perfume');
  assert.equal(isPerfumeProduct({}), true);
  assert.equal(getProductType({ productType: 'Air Freshener' }), 'Air Freshener');
  assert.equal(isPerfumeProduct({ productType: 'Body Splash' }), false);
  assert.equal(getProductType({ productType: 'unknown' }), 'Perfume');
});

test('duplicate products match case and punctuation differences but allow a different brand', () => {
  const existing = [{ id: 'good-girl', name: 'Good Girl', brand: 'Carolina Herrera' }];
  assert.equal(
    findDuplicateProduct(existing, { name: 'GOOD-GIRL', brand: 'CAROLINA HERRERA' }),
    existing[0],
  );
  assert.equal(
    findDuplicateProduct(existing, { name: 'Good Girl', brand: 'Another Brand' }),
    undefined,
  );
  assert.equal(
    findDuplicateProduct(existing, { name: 'Good Girl', brand: 'Carolina Herrera' }, 'good-girl'),
    undefined,
  );
});

test('generated product IDs are five uppercase letters or digits', () => {
  assert.match(generateProductId(), /^[A-Z0-9]{5}$/);
});

test('Cloudinary product images request responsive automatic format and compression', () => {
  assert.equal(
    optimizedProductImage('https://res.cloudinary.com/demo/image/upload/v123/product.jpg'),
    'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_720/v123/product.jpg',
  );
  assert.equal(
    optimizedProductImage('https://res.cloudinary.com/demo/image/upload/c_fill,w_500/v123/product.jpg'),
    'https://res.cloudinary.com/demo/image/upload/c_fill,w_500/v123/product.jpg',
  );
  assert.equal(optimizedProductImage('https://images.example.test/product.jpg'), 'https://images.example.test/product.jpg');
  assert.equal(
    optimizedCloudinaryImage('https://res.cloudinary.com/demo/image/upload/v123/hero.jpg'),
    'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_1600/v123/hero.jpg',
  );
});

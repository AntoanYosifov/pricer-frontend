import { ProductPage } from './product';
import { toProductPage } from './product-page-check';

const PAGE: ProductPage = {
  products: [
    {
      slug: 'butter',
      name: 'Butter',
      category: 'milch',
      unitType: 'WEIGHT',
      stores: [
        {
          retailerCode: 'spar',
          retailerName: 'SPAR',
          url: 'https://shop.example/butter',
          price: 1.5,
          observedOn: '2026-12-26',
          badge: { type: 'GOOD_PRICE', usualPrice: 1.9, percentBelowUsual: 21.1 },
        },
      ],
    },
  ],
  page: 0,
  size: 20,
  totalProducts: 1,
  totalPages: 1,
};

/** The page as the backend would send it with every field of that name renamed. */
function withRenamed(field: string): unknown {
  return JSON.parse(JSON.stringify(PAGE).replaceAll(`"${field}":`, `"${field}Renamed":`));
}

describe('toProductPage', () => {
  it('accepts a full page', () => {
    expect(toProductPage(PAGE)).toBe(PAGE);
  });

  it('accepts null where the backend may send it', () => {
    const text = JSON.stringify(PAGE).replace(
      /"(url|price|observedOn|usualPrice|percentBelowUsual)":("[^"]*"|[\d.]+)/g,
      '"$1":null',
    );

    expect(text.match(/null/g)).toHaveLength(5);
    expect(() => toProductPage(JSON.parse(text))).not.toThrow();
  });

  it.each([
    ['products', 'answer.products'],
    ['page', 'answer.page'],
    ['size', 'answer.size'],
    ['totalProducts', 'answer.totalProducts'],
    ['totalPages', 'answer.totalPages'],
    ['slug', 'answer.products[0].slug'],
    ['name', 'answer.products[0].name'],
    ['category', 'answer.products[0].category'],
    ['unitType', 'answer.products[0].unitType'],
    ['stores', 'answer.products[0].stores'],
    ['retailerCode', 'answer.products[0].stores[0].retailerCode'],
    ['retailerName', 'answer.products[0].stores[0].retailerName'],
    ['url', 'answer.products[0].stores[0].url'],
    ['price', 'answer.products[0].stores[0].price'],
    ['observedOn', 'answer.products[0].stores[0].observedOn'],
    ['badge', 'answer.products[0].stores[0].badge'],
    ['type', 'answer.products[0].stores[0].badge.type'],
    ['usualPrice', 'answer.products[0].stores[0].badge.usualPrice'],
    ['percentBelowUsual', 'answer.products[0].stores[0].badge.percentBelowUsual'],
  ])('refuses an answer in which %s was renamed', (field, place) => {
    expect(() => toProductPage(withRenamed(field))).toThrow(`${place} is missing`);
  });

  it('refuses a price sent as text', () => {
    const text = JSON.stringify(PAGE).replace('"price":1.5', '"price":"1.5"');

    expect(() => toProductPage(JSON.parse(text))).toThrow('stores[0].price');
  });

  it.each([[null], [[]], ['text']])('refuses %j', (body) => {
    expect(() => toProductPage(body)).toThrow('Unexpected answer');
  });
});

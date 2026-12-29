import { ProductDetails, ProductPage } from './product';
import { toProductDetails, toProductPage } from './product-check';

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

  /** The page with one value replaced in the last store of the last product, so that a check of only the first one fails. */
  function withLast(
    change: (last: { product: object; store: object; badge: object }) => void,
  ): unknown {
    const page = structuredClone({ ...PAGE, products: [PAGE.products[0], PAGE.products[0]] });
    const product = structuredClone(PAGE.products[0]);
    const store = structuredClone(product?.stores[0]);
    if (!product || !store) throw new Error('the sample needs a product with a store');
    product.stores.push(store);
    page.products[1] = product;
    change({ product, store, badge: store.badge });
    return page;
  }

  it('accepts several products and stores', () => {
    expect(() => toProductPage(withLast(() => undefined))).not.toThrow();
  });

  it.each<[string, unknown]>([
    ['name', null],
    ['name', 7],
    ['stores', null],
    ['stores', {}],
  ])('refuses a product whose %s is %j', (field, value) => {
    const page = withLast(({ product }) => Object.assign(product, { [field]: value }));

    expect(() => toProductPage(page)).toThrow(`answer.products[1].${field} is missing`);
  });

  it.each<[string, unknown]>([
    ['retailerName', null],
    ['price', '1.5'],
    ['price', true],
    ['observedOn', '26.12.2026'],
    ['observedOn', '20261226'],
    ['badge', null],
  ])('refuses a store whose %s is %j', (field, value) => {
    const page = withLast(({ store }) => Object.assign(store, { [field]: value }));

    expect(() => toProductPage(page)).toThrow(`answer.products[1].stores[1].${field} is missing`);
  });

  it('refuses a badge without a type', () => {
    const page = withLast(({ badge }) => Object.assign(badge, { type: null }));

    expect(() => toProductPage(page)).toThrow('answer.products[1].stores[1].badge.type is missing');
  });

  it('refuses a page count that is null', () => {
    expect(() => toProductPage({ ...PAGE, totalPages: null })).toThrow('answer.totalPages');
  });

  it.each([[null], [[]], ['text']])('refuses %j', (body) => {
    expect(() => toProductPage(body)).toThrow('Unexpected answer');
  });
});

describe('toProductDetails', () => {
  const DETAILS: ProductDetails = {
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
        history: [
          { observedOn: '2026-12-25', price: null, onPromotion: null },
          { observedOn: '2026-12-26', price: 1.5, onPromotion: true },
        ],
      },
    ],
  };

  /** The details with one value replaced: in the product, its store or the last day of the history. */
  function withChange(where: 'product' | 'store' | 'day', field: string, value: unknown): unknown {
    const product = structuredClone(DETAILS);
    const store = product.stores[0];
    const day = store?.history[1];
    if (!store || !day) throw new Error('the sample needs a store with two days');
    Object.assign({ product, store, day }[where], { [field]: value });
    return product;
  }

  it('accepts a full answer, and a store without a history', () => {
    expect(toProductDetails(DETAILS)).toBe(DETAILS);
    expect(() => toProductDetails(withChange('store', 'history', []))).not.toThrow();
  });

  it.each<['product' | 'store' | 'day', string, unknown, string]>([
    ['product', 'slug', undefined, 'answer.slug'],
    ['product', 'name', undefined, 'answer.name'],
    ['product', 'category', undefined, 'answer.category'],
    ['product', 'unitType', undefined, 'answer.unitType'],
    ['product', 'stores', undefined, 'answer.stores'],
    ['store', 'retailerName', undefined, 'answer.stores[0].retailerName'],
    ['store', 'history', undefined, 'answer.stores[0].history'],
    ['store', 'history', null, 'answer.stores[0].history'],
    ['day', 'observedOn', undefined, 'answer.stores[0].history[1].observedOn'],
    ['day', 'observedOn', null, 'answer.stores[0].history[1].observedOn'],
    ['day', 'observedOn', '26.12.2026', 'answer.stores[0].history[1].observedOn'],
    ['day', 'price', undefined, 'answer.stores[0].history[1].price'],
    ['day', 'price', '1.5', 'answer.stores[0].history[1].price'],
    ['day', 'onPromotion', undefined, 'answer.stores[0].history[1].onPromotion'],
    ['day', 'onPromotion', 'yes', 'answer.stores[0].history[1].onPromotion'],
  ])('refuses a %s whose %s is %j', (where, field, value, place) => {
    expect(() => toProductDetails(withChange(where, field, value))).toThrow(`${place} is missing`);
  });
});

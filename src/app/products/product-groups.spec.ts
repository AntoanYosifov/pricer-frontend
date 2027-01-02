import { BadgeType, Product } from './product';
import {
  countStillLearning,
  findGroup,
  PRODUCT_GROUPS,
  toSections,
  withGoodPrice,
} from './product-groups';

function product(slug: string, category: string, ...badges: BadgeType[]): Product {
  return {
    slug,
    name: slug,
    category,
    unitType: 'PIECE',
    stores: badges.map((type) => ({
      retailerCode: 'SPAR',
      retailerName: 'SPAR',
      url: null,
      price: 1,
      observedOn: '2026-12-26',
      badge: { type, usualPrice: null, percentBelowUsual: null },
    })),
  };
}

const slugs = (products: Product[]): string[] => products.map(({ slug }) => slug);

describe('product groups', () => {
  it.each([
    ['obst', 'fruit-vegetables'],
    ['eier', 'dairy-eggs'],
    ['fisch', 'meat-fish'],
    ['reis', 'bread-pasta'],
    ['tiefkuehlgemuese', 'frozen'],
    ['mineralwasser', 'drinks'],
    ['a-category-added-later', 'pantry'],
  ])('puts %s into %s', (category, key) => {
    expect(toSections([product('one', category)]).map((section) => section.key)).toEqual([key]);
  });

  it('lists the groups in the order of the navigation, and none without products', () => {
    const sections = toSections([
      product('sugar', 'zucker'),
      product('milk', 'milch'),
      product('apples', 'obst'),
      product('eggs', 'eier'),
    ]);

    expect(sections.map(({ key, products }) => [key, slugs(products)])).toEqual([
      ['fruit-vegetables', ['apples']],
      ['dairy-eggs', ['milk', 'eggs']],
      ['pantry', ['sugar']],
    ]);
  });

  it('finds a group by its address', () => {
    expect(findGroup('good-prices')?.title).toBe('Good prices right now');
    expect(PRODUCT_GROUPS.map(({ key }) => findGroup(key)?.key)).toEqual(
      PRODUCT_GROUPS.map(({ key }) => key),
    );
    expect(findGroup('no-such-group')).toBeUndefined();
  });

  it('counts a price as good when it is good in one store', () => {
    const products = [
      product('good', 'obst', 'GOOD_PRICE'),
      product('lowest', 'obst', 'NORMAL', 'LOWEST_SEEN'),
      product('normal', 'obst', 'NORMAL'),
      product('higher', 'obst', 'HIGHER_THAN_USUAL'),
      product('no-store', 'obst'),
    ];

    expect(slugs(withGoodPrice(products))).toEqual(['good', 'lowest']);
  });

  it('counts a product as still learning only when no store can be judged', () => {
    const products = [
      product('learning', 'obst', 'STILL_LEARNING', 'STILL_LEARNING'),
      product('one-store-known', 'obst', 'STILL_LEARNING', 'NORMAL'),
      product('no-store', 'obst'),
    ];

    expect(countStillLearning(products)).toBe(1);
  });
});

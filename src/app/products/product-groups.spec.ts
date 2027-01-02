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
      unitPrice: null,
      observedOn: '2026-12-26',
      badge: { type, usualPrice: null, percentBelowUsual: null },
    })),
  };
}

const slugs = (products: Product[]): string[] => products.map(({ slug }) => slug);

describe('product groups', () => {
  it.each([
    ['fruit-vegetables', ['obst', 'gemuese', 'kartoffeln']],
    ['dairy-eggs', ['milch', 'butter', 'kaese', 'joghurt', 'topfen', 'sauerrahm', 'obers', 'eier']],
    ['meat-fish', ['fleisch', 'gefluegel', 'wurst', 'fisch']],
    ['bread-pasta', ['brot', 'teigwaren', 'reis', 'mehl']],
    ['frozen', ['tiefkuehlgemuese', 'tiefkuehl-kartoffelprodukte', 'eis']],
    ['drinks', ['kaffee', 'mineralwasser', 'saft', 'limonade', 'energydrink']],
    ['snacks', ['schokolade', 'kekse-und-waffeln', 'knabbergebaeck', 'dessert']],
    ['pantry', ['zucker', 'a-category-added-later']],
  ])('puts into %s the categories %j', (key, categories) => {
    const sections = toSections(categories.map((category) => product(category, category)));

    expect(sections.map((section) => [section.key, slugs(section.products)])).toEqual([
      [key, categories],
    ]);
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

  it('counts a price as good when it is clearly below the usual one in one store', () => {
    const lowest = (slug: string, percentBelowUsual: number | null): Product => {
      const { stores, ...rest } = product(slug, 'obst', 'NORMAL', 'LOWEST_SEEN');
      return {
        ...rest,
        stores: stores.map((store) => ({ ...store, badge: { ...store.badge, percentBelowUsual } })),
      };
    };
    const products = [
      product('good', 'obst', 'GOOD_PRICE'),
      lowest('lowest', 10),
      lowest('not-quite', 9.9),
      lowest('unknown', null),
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

import { Product } from './product';

export interface ProductGroup {
  /** In the address: ?group=dairy-eggs */
  key: string;
  title: string;
}

export interface ProductSection extends ProductGroup {
  products: Product[];
}

export const GOOD_PRICES: ProductGroup = { key: 'good-prices', title: 'Good prices right now' };

/** Takes every category that no other group names, so a new one in the backend never hides its products. */
const PANTRY: ProductGroup = { key: 'pantry', title: 'Pantry' };

/** The backend's categories are as fine as a shelf label. A reader looks for the aisle. */
const AISLES: (ProductGroup & { categories: string[] })[] = [
  {
    key: 'fruit-vegetables',
    title: 'Fruit and vegetables',
    categories: ['obst', 'gemuese', 'kartoffeln'],
  },
  {
    key: 'dairy-eggs',
    title: 'Dairy and eggs',
    categories: ['milch', 'butter', 'kaese', 'joghurt', 'topfen', 'sauerrahm', 'obers', 'eier'],
  },
  {
    key: 'meat-fish',
    title: 'Meat and fish',
    categories: ['fleisch', 'gefluegel', 'wurst', 'fisch'],
  },
  {
    key: 'bread-pasta',
    title: 'Bread and pasta',
    categories: ['brot', 'teigwaren', 'reis', 'mehl'],
  },
  {
    key: 'frozen',
    title: 'Frozen',
    categories: ['tiefkuehlgemuese', 'tiefkuehl-kartoffelprodukte', 'eis'],
  },
  {
    key: 'drinks',
    title: 'Drinks',
    categories: ['kaffee', 'mineralwasser', 'saft', 'limonade', 'energydrink'],
  },
  {
    key: 'snacks',
    title: 'Snacks',
    categories: ['schokolade', 'kekse-und-waffeln', 'knabbergebaeck', 'dessert'],
  },
];

/** In the order of the navigation and of the list. */
export const PRODUCT_GROUPS: ProductGroup[] = [...AISLES, PANTRY].map(({ key, title }) => ({
  key,
  title,
}));

/** Undefined for an address nobody links to. */
export function findGroup(key: string): ProductGroup | undefined {
  return [GOOD_PRICES, ...PRODUCT_GROUPS].find((group) => group.key === key);
}

/** The groups that have products, each product in exactly one of them. */
export function toSections(products: Product[]): ProductSection[] {
  return PRODUCT_GROUPS.map((group) => ({
    ...group,
    products: products.filter((product) => groupKeyOf(product) === group.key),
  })).filter((section) => section.products.length > 0);
}

/**
 * What the backend calls a good price too (its setting pricer.badge.band-percent). It calls a price the lowest one even when it is a single cent below the
 * usual one: a true badge, but no reason to buy now.
 */
const CLEARLY_BELOW_PERCENT = 10;

/** Products whose price is clearly below the usual one in at least one store. */
export function withGoodPrice(products: Product[]): Product[] {
  return products.filter((product) =>
    product.stores.some(
      ({ badge }) =>
        badge.type === 'GOOD_PRICE' ||
        (badge.type === 'LOWEST_SEEN' && (badge.percentBelowUsual ?? 0) >= CLEARLY_BELOW_PERCENT),
    ),
  );
}

/** Products we can't judge yet, because every store's history is still too short. */
export function countStillLearning(products: Product[]): number {
  return products.filter(
    ({ stores }) =>
      stores.length > 0 && stores.every(({ badge }) => badge.type === 'STILL_LEARNING'),
  ).length;
}

function groupKeyOf(product: Product): string {
  return (AISLES.find((aisle) => aisle.categories.includes(product.category)) ?? PANTRY).key;
}

export type BadgeType =
  | 'LOWEST_SEEN'
  | 'GOOD_PRICE'
  | 'NORMAL'
  | 'HIGHER_THAN_USUAL'
  | 'STILL_LEARNING'
  | 'NO_CURRENT_PRICE';

export interface Badge {
  type: BadgeType;
  usualPrice: number | null;
  /** Negative when the price is above the usual one. */
  percentBelowUsual: number | null;
}

export type UnitType = 'WEIGHT' | 'VOLUME' | 'PIECE';

export interface StorePrice {
  retailerCode: string;
  retailerName: string;
  url: string | null;
  /** Null with a date: unavailable that day. Null without a date: no recent observation. */
  price: number | null;
  /** For 1 kg, 1 litre or 1 piece, whichever the product's unitType says. Null when the store gives none. */
  unitPrice: number | null;
  observedOn: string | null;
  badge: Badge;
}

export interface Product {
  slug: string;
  name: string;
  category: string;
  unitType: UnitType;
  stores: StorePrice[];
}

export interface ProductPage {
  products: Product[];
  /** Counts from 0. The address bar counts from 1. */
  page: number;
  size: number;
  totalProducts: number;
  totalPages: number;
}

export interface DailyPrice {
  observedOn: string;
  /** Null: unavailable that day. */
  price: number | null;
  /** Null: the store didn't say. */
  onPromotion: boolean | null;
}

export interface StoreDetails extends StorePrice {
  /** Oldest first. A day without an observation is left out. */
  history: DailyPrice[];
}

export interface ProductDetails extends Omit<Product, 'stores'> {
  stores: StoreDetails[];
}

export interface TrendMonth {
  /** Year and month, such as 2026-11. */
  month: string;
  /** Relative to the average of the base year, which is 100. Not a price in euros. */
  index: number;
}

/** How prices of a whole food group moved in Austria. Often broader than the product, and never about one store. */
export interface NationalTrend {
  /** Null when there is no trend for the product. The months are empty then. */
  group: { code: string; name: string } | null;
  latestMonth: string | null;
  /** Negative when prices are lower than a year before. */
  percentVsYearAgo: number | null;
  baseYear: number;
  /** Oldest first. A month without a value is left out. */
  months: TrendMonth[];
  /** The licence of the data requires showing it. */
  source: { text: string; url: string; license: string; licenseUrl: string; note: string };
}

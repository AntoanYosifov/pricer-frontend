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

export interface StorePrice {
  retailerCode: string;
  retailerName: string;
  url: string | null;
  /** Null with a date: unavailable that day. Null without a date: no recent observation. */
  price: number | null;
  observedOn: string | null;
  badge: Badge;
}

export interface Product {
  slug: string;
  name: string;
  category: string;
  unitType: 'WEIGHT' | 'VOLUME' | 'PIECE';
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

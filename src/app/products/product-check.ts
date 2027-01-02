import {
  Badge,
  DailyPrice,
  NationalTrend,
  Product,
  ProductDetails,
  ProductPage,
  StoreDetails,
  StorePrice,
  TrendMonth,
} from './product';

/** Throws and names the place when a value is not what the page needs. */
type Check = (value: unknown, place: string) => void;

const text: Check = (value, place) => {
  if (typeof value !== 'string') fail(place);
};
/** A date in another format would break the page while it draws, or show a wrong day. */
const isoDate: Check = (value, place) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail(place);
};
const isoMonth: Check = (value, place) => {
  if (typeof value !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) fail(place);
};
const number: Check = (value, place) => {
  if (typeof value !== 'number') fail(place);
};
const yesOrNo: Check = (value, place) => {
  if (typeof value !== 'boolean') fail(place);
};

function orNull(check: Check): Check {
  return (value, place) => {
    if (value !== null) check(value, place);
  };
}

function listOf(check: Check): Check {
  return (value, place) => {
    if (!Array.isArray(value)) fail(place);
    value.forEach((entry, index) => {
      check(entry, `${place}[${String(index)}]`);
    });
  };
}

/** T makes the compiler ask for a check for every field of the type. */
function fieldsOf<T>(checks: Record<keyof T, Check>): Check {
  return (value, place) => {
    if (typeof value !== 'object' || value === null) fail(place);
    for (const [field, check] of Object.entries<Check>(checks)) {
      check((value as Record<string, unknown>)[field], `${place}.${field}`);
    }
  };
}

function fail(place: string): never {
  throw new Error(`Unexpected answer from the backend: ${place} is missing or has another form`);
}

const storePriceChecks: Record<keyof StorePrice, Check> = {
  retailerCode: text,
  retailerName: text,
  url: orNull(text),
  price: orNull(number),
  unitPrice: orNull(number),
  observedOn: orNull(isoDate),
  badge: fieldsOf<Badge>({
    // Any text: a badge type the backend adds later has its own neutral label.
    type: text,
    usualPrice: orNull(number),
    percentBelowUsual: orNull(number),
  }),
};

const checkProductPage = fieldsOf<ProductPage>({
  products: listOf(
    fieldsOf<Product>({
      slug: text,
      name: text,
      category: text,
      unitType: text,
      stores: listOf(fieldsOf<StorePrice>(storePriceChecks)),
    }),
  ),
  page: number,
  size: number,
  totalProducts: number,
  totalPages: number,
});

const checkProductDetails = fieldsOf<ProductDetails>({
  slug: text,
  name: text,
  category: text,
  unitType: text,
  stores: listOf(
    fieldsOf<StoreDetails>({
      ...storePriceChecks,
      history: listOf(
        fieldsOf<DailyPrice>({
          observedOn: isoDate,
          price: orNull(number),
          onPromotion: orNull(yesOrNo),
        }),
      ),
    }),
  ),
});

const checkNationalTrend = fieldsOf<NationalTrend>({
  group: orNull(fieldsOf<NonNullable<NationalTrend['group']>>({ code: text, name: text })),
  latestMonth: orNull(isoMonth),
  percentVsYearAgo: orNull(number),
  baseYear: number,
  months: listOf(fieldsOf<TrendMonth>({ month: isoMonth, index: number })),
  source: fieldsOf<NationalTrend['source']>({
    text,
    url: text,
    license: text,
    licenseUrl: text,
    note: text,
  }),
});

/** TypeScript's types are gone when the app runs, so a field renamed in the backend is only noticed here. */
export function toProductPage(body: unknown): ProductPage {
  checkProductPage(body, 'answer');
  return body as ProductPage;
}

export function toProductDetails(body: unknown): ProductDetails {
  checkProductDetails(body, 'answer');
  return body as ProductDetails;
}

export function toNationalTrend(body: unknown): NationalTrend {
  checkNationalTrend(body, 'answer');
  return body as NationalTrend;
}

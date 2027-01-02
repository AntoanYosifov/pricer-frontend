import { httpResource, HttpResourceRef } from '@angular/common/http';
import { Signal } from '@angular/core';
import { NationalTrend, ProductDetails, ProductPage } from './product';
import { toNationalTrend, toProductDetails, toProductPage } from './product-check';

/** The most the backend gives at once: all products fit on one page for now. */
const PAGE_SIZE = 100;

/** Loads again whenever the page or the search changes. Page numbers count from 1, the backend counts from 0. */
export function injectProductPage(
  pageNumber: Signal<number>,
  search: Signal<string>,
): HttpResourceRef<ProductPage | undefined> {
  return httpResource(
    () => ({
      url: '/api/products',
      params: {
        page: pageNumber() - 1,
        size: PAGE_SIZE,
        ...(search() === '' ? {} : { search: search() }),
      },
    }),
    { parse: logFailure(toProductPage) },
  );
}

/** Loads again whenever the slug changes. An unknown product ends in the error state with status code 404. */
export function injectProductDetails(
  slug: Signal<string>,
): HttpResourceRef<ProductDetails | undefined> {
  return httpResource(() => `/api/products/${encodeURIComponent(slug())}`, {
    parse: logFailure(toProductDetails),
  });
}

/** Loads again whenever the slug changes. A product without a trend gets an answer without months. */
export function injectNationalTrend(
  slug: Signal<string>,
): HttpResourceRef<NationalTrend | undefined> {
  return httpResource(() => `/api/products/${encodeURIComponent(slug())}/national-trend`, {
    parse: logFailure(toNationalTrend),
  });
}

/**
 * An answer in another shape ends in the resource's error state, like a failed request. The reader sees the normal
 * error message; which field is wrong goes to the console.
 */
function logFailure<T>(parse: (body: unknown) => T): (body: unknown) => T {
  return (body) => {
    try {
      return parse(body);
    } catch (error) {
      console.error(error);
      throw error;
    }
  };
}

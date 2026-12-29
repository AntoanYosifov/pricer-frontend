import { httpResource, HttpResourceRef } from '@angular/common/http';
import { Signal } from '@angular/core';
import { ProductDetails, ProductPage } from './product';
import { toProductDetails, toProductPage } from './product-check';

/** Loads again whenever the page number changes. Page numbers count from 1, the backend counts from 0. */
export function injectProductPage(
  pageNumber: Signal<number>,
): HttpResourceRef<ProductPage | undefined> {
  return httpResource(() => ({ url: '/api/products', params: { page: pageNumber() - 1 } }), {
    parse: logFailure(toProductPage),
  });
}

/** Loads again whenever the slug changes. An unknown product ends in the error state with status code 404. */
export function injectProductDetails(
  slug: Signal<string>,
): HttpResourceRef<ProductDetails | undefined> {
  return httpResource(() => `/api/products/${encodeURIComponent(slug())}`, {
    parse: logFailure(toProductDetails),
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

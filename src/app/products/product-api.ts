import { httpResource, HttpResourceRef } from '@angular/common/http';
import { Signal } from '@angular/core';
import { ProductPage } from './product';
import { toProductPage } from './product-page-check';

/**
 * Loads again whenever the page number changes. Page numbers count from 1, the backend counts from 0.
 * An answer in another shape ends in the resource's error state, like a failed request.
 */
export function injectProductPage(
  pageNumber: Signal<number>,
): HttpResourceRef<ProductPage | undefined> {
  return httpResource(() => ({ url: '/api/products', params: { page: pageNumber() - 1 } }), {
    parse: (body) => {
      try {
        return toProductPage(body);
      } catch (error) {
        // The reader sees the normal error message; which field is wrong goes to the console.
        console.error(error);
        throw error;
      }
    },
  });
}

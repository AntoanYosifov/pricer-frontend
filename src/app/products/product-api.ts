import { httpResource, HttpResourceRef } from '@angular/common/http';
import { Signal } from '@angular/core';
import { ProductPage } from './product';

/** Loads again whenever the page number changes. Page numbers count from 1, the backend counts from 0. */
export function injectProductPage(
  pageNumber: Signal<number>,
): HttpResourceRef<ProductPage | undefined> {
  return httpResource(() => ({ url: '/api/products', params: { page: pageNumber() - 1 } }), {
    parse: toProductPage,
  });
}

/** An answer in another shape becomes the page's error state. Without this check, the page would stay blank. */
function toProductPage(body: unknown): ProductPage {
  const page = body as Partial<ProductPage> | null;
  if (!Array.isArray(page?.products) || typeof page.totalPages !== 'number') {
    throw new Error('GET /api/products did not answer with a page of products');
  }
  return page as ProductPage;
}

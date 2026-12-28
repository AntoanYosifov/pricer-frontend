import { httpResource, HttpResourceRef } from '@angular/common/http';
import { Signal } from '@angular/core';
import { ProductPage } from './product';

/** Loads again whenever the page number changes. Page numbers count from 1, the backend counts from 0. */
export function injectProductPage(
  pageNumber: Signal<number>,
): HttpResourceRef<ProductPage | undefined> {
  return httpResource<ProductPage>(() => ({
    url: '/api/products',
    params: { page: pageNumber() - 1 },
  }));
}

import { httpResource, HttpResourceRef } from '@angular/common/http';
import { Product } from './product';

export function injectProducts(): HttpResourceRef<Product[] | undefined> {
  return httpResource<Product[]>(() => '/api/products');
}

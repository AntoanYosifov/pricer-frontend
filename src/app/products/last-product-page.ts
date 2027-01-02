import { Injectable } from '@angular/core';
import { ProductPage } from './product';

/** Remembers the list while the reader looks at a product, so Back finds it at the same scroll position. */
@Injectable({ providedIn: 'root' })
export class LastProductPage {
  value: ProductPage | undefined;
  /** What the reader searched for to get this list. Empty without a search. */
  search = '';
}

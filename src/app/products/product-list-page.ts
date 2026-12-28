import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { badgeLabel } from './badge-label';
import { toPageNumber } from './page-number';
import { ProductPage } from './product';
import { injectProductPage } from './product-api';

@Component({
  imports: [CurrencyPipe, DatePipe, RouterLink],
  selector: 'app-product-list-page',
  templateUrl: './product-list-page.html',
})
export class ProductListPage {
  /** The router fills this from ?page= in the address. */
  readonly page = input(1, { transform: toPageNumber });

  protected readonly productPage = injectProductPage(this.page);
  /** Keeps the old list while the next page loads, so keyboard focus and the scroll position survive. */
  protected readonly shownPage = linkedSignal<
    { loaded: ProductPage | undefined; isLoading: boolean },
    ProductPage | undefined
  >({
    source: () => ({
      loaded: this.productPage.hasValue() ? this.productPage.value() : undefined,
      isLoading: this.productPage.isLoading(),
    }),
    computation: ({ loaded, isLoading }, previous) =>
      loaded ?? (isLoading ? previous?.value : undefined),
  });
  protected readonly badgeLabel = badgeLabel;
}

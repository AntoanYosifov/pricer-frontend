import { Component, effect, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LastProductPage } from './last-product-page';
import { toPageNumber } from './page-number';
import { ProductPage } from './product';
import { injectProductPage } from './product-api';
import { StorePriceText } from './store-price-text';

@Component({
  imports: [RouterLink, StorePriceText],
  selector: 'app-product-list-page',
  styleUrl: './product-list-page.css',
  templateUrl: './product-list-page.html',
})
export class ProductListPage {
  /** The router fills this from ?page= in the address. */
  readonly page = input(1, { transform: toPageNumber });

  protected readonly productPage = injectProductPage(this.page);
  private readonly lastPage = inject(LastProductPage);
  /** Keeps the old list while the next one loads, so keyboard focus and the scroll position survive. */
  protected readonly shownPage = linkedSignal<
    { loaded: ProductPage | undefined; isLoading: boolean; pageNumber: number },
    ProductPage | undefined
  >({
    source: () => ({
      loaded: this.productPage.hasValue() ? this.productPage.value() : undefined,
      isLoading: this.productPage.isLoading(),
      pageNumber: this.page(),
    }),
    computation: ({ loaded, isLoading, pageNumber }, previous) =>
      loaded ?? (isLoading ? (previous?.value ?? this.remembered(pageNumber)) : undefined),
  });

  constructor() {
    effect(() => {
      if (this.productPage.hasValue()) this.lastPage.value = this.productPage.value();
    });
  }

  private remembered(pageNumber: number): ProductPage | undefined {
    const last = this.lastPage.value;
    return last?.page === pageNumber - 1 ? last : undefined;
  }
}

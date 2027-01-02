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

  /** The router fills this from ?search= in the address. */
  readonly search = input('', { transform: toSearch });

  protected readonly productPage = injectProductPage(this.page, this.search);
  private readonly lastPage = inject(LastProductPage);
  /** Keeps the old list while the next one loads, so keyboard focus and the scroll position survive. */
  protected readonly shownPage = linkedSignal<
    { loaded: ProductPage | undefined; isLoading: boolean; pageNumber: number; search: string },
    ProductPage | undefined
  >({
    source: () => ({
      loaded: this.productPage.hasValue() ? this.productPage.value() : undefined,
      isLoading: this.productPage.isLoading(),
      pageNumber: this.page(),
      search: this.search(),
    }),
    computation: ({ loaded, isLoading, pageNumber, search }, previous) =>
      loaded ?? (isLoading ? (previous?.value ?? this.remembered(pageNumber, search)) : undefined),
  });

  constructor() {
    effect(() => {
      const loaded = this.productPage.hasValue() ? this.productPage.value() : undefined;
      // A search counts as soon as it is made: its results may still be on the way when the reader opens a product.
      if (loaded !== undefined || this.lastPage.search !== this.search()) {
        this.lastPage.value = loaded;
      }
      this.lastPage.search = this.search();
    });
  }

  /** Null leaves the search out of the address. */
  protected pageLink(pageNumber: number): { page: number; search: string | null } {
    return { page: pageNumber, search: this.search() || null };
  }

  private remembered(pageNumber: number, search: string): ProductPage | undefined {
    const last = this.lastPage.value;
    return last?.page === pageNumber - 1 && this.lastPage.search === search ? last : undefined;
  }
}

/** A search for nothing but spaces is no search. */
function toSearch(text: unknown): string {
  // An address with two searches gives a list.
  return typeof text === 'string' ? text.trim() : '';
}

import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { LastProductPage } from './last-product-page';
import { toPricePeriods } from './price-periods';
import { injectProductDetails } from './product-api';
import { StorePriceText } from './store-price-text';

@Component({
  imports: [CurrencyPipe, DatePipe, RouterLink, StorePriceText],
  selector: 'app-product-details-page',
  templateUrl: './product-details-page.html',
})
export class ProductDetailsPage {
  /** The router fills this from the address. */
  readonly slug = input.required<string>();

  protected readonly product = injectProductDetails(this.slug);
  protected readonly stores = computed(() =>
    this.product.hasValue()
      ? this.product
          .value()
          .stores.map((store) => ({ ...store, periods: toPricePeriods(store.history) }))
      : [],
  );
  /** Leads back to the page of the list the reader came from. */
  protected readonly listPage = toQueryParams(inject(LastProductPage).value?.page);

  constructor() {
    const title = inject(Title);
    effect(() => {
      title.setTitle(this.product.hasValue() ? `${this.product.value().name} | Pricer` : 'Pricer');
    });
  }
}

function toQueryParams(pageFromZero = 0): { page?: number } {
  return pageFromZero > 0 ? { page: pageFromZero + 1 } : {};
}

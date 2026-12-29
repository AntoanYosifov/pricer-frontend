import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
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
}

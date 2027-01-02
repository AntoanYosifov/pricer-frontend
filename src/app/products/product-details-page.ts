import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { LastProductPage } from './last-product-page';
import { NationalTrendPanel } from './national-trend-panel';
import { PriceChart } from './price-chart';
import { toChartDays } from './price-chart-days';
import { toPricePeriods } from './price-periods';
import { injectProductDetails } from './product-api';
import { StorePriceText } from './store-price-text';

@Component({
  imports: [CurrencyPipe, DatePipe, NationalTrendPanel, PriceChart, RouterLink, StorePriceText],
  selector: 'app-product-details-page',
  styleUrl: './product-details-page.css',
  templateUrl: './product-details-page.html',
})
export class ProductDetailsPage {
  /** The router fills this from the address. */
  readonly slug = input.required<string>();

  protected readonly product = injectProductDetails(this.slug);
  protected readonly stores = computed(() =>
    this.product.hasValue()
      ? this.product.value().stores.map((store) => ({
          ...store,
          chart: toChartDays(store.history, store.badge.usualPrice),
          periods: toPricePeriods(store.history),
        }))
      : [],
  );
  private readonly lastPage = inject(LastProductPage);
  /** Leads back to the list the reader came from. */
  protected readonly listName =
    this.lastPage.search === ''
      ? (this.lastPage.group?.title ?? 'All products')
      : 'Back to the results';
  protected readonly listPage = toQueryParams(this.lastPage);

  constructor() {
    const title = inject(Title);
    effect(() => {
      title.setTitle(this.product.hasValue() ? `${this.product.value().name} | Pricer` : 'Pricer');
    });
  }
}

function toQueryParams({ value, search, group }: LastProductPage): {
  page?: number;
  search?: string;
  group?: string;
} {
  const pageFromZero = value?.page ?? 0;
  return {
    ...(pageFromZero > 0 ? { page: pageFromZero + 1 } : {}),
    ...(search === '' ? {} : { search }),
    ...(group === undefined ? {} : { group: group.key }),
  };
}

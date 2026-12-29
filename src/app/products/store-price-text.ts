import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { badgeLabel } from './badge-label';
import { StorePrice } from './product';

/** The latest price of one store and what we make of it, in words. */
@Component({
  imports: [CurrencyPipe, DatePipe],
  selector: 'app-store-price',
  template: `
    @let latest = store();
    @if (latest.price !== null) {
      {{ latest.price | currency: 'EUR' }} on {{ latest.observedOn | date: 'd MMM y' }}
      <br />
      {{ badgeLabel(latest.badge) }}
    } @else if (latest.observedOn !== null) {
      Unavailable on {{ latest.observedOn | date: 'd MMM y' }}
    } @else {
      No recent price
    }
  `,
})
export class StorePriceText {
  readonly store = input.required<StorePrice>();
  protected readonly badgeLabel = badgeLabel;
}

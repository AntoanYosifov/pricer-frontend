import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { badgeLabel } from './badge-label';
import { StorePrice } from './product';

/** Nothing for a unit the backend adds later: a second price without a unit would only confuse. */
const UNITS: Record<string, string | undefined> = {
  WEIGHT: 'per kg',
  VOLUME: 'per litre',
  PIECE: 'each',
};

/** The latest price of one store and what we make of it. The page around it places the parts: price, when, badge. */
@Component({
  imports: [CurrencyPipe, DatePipe],
  selector: 'app-store-price',
  styleUrl: './store-price-text.css',
  template: `
    @let latest = store();
    @if (latest.price !== null) {
      <span class="price">{{ latest.price | currency: 'EUR' }}</span>&ngsp;
      @if (latest.unitPrice !== null && UNITS[unitType()]) {
        <span class="unit">{{ latest.unitPrice | currency: 'EUR' }} {{ UNITS[unitType()] }}</span
        >&ngsp;
      }
      @if (latest.observedOn !== listDate()) {
        <span class="when">on {{ latest.observedOn | date: 'd MMM y' }}</span
        >&ngsp;
      }
      <span class="badge" [attr.data-type]="latest.badge.type">{{ badgeLabel(latest.badge) }}</span>
    } @else if (latest.observedOn !== null) {
      <span class="when">Unavailable on {{ latest.observedOn | date: 'd MMM y' }}</span>
    } @else {
      <span class="when">No recent price</span>
    }
  `,
})
export class StorePriceText {
  readonly store = input.required<StorePrice>();
  readonly unitType = input.required<string>();
  /** A date that already stands above the whole list, so this price doesn't repeat it. */
  readonly listDate = input<string | null>(null);
  protected readonly badgeLabel = badgeLabel;
  protected readonly UNITS = UNITS;
}

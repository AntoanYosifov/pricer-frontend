import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ListAddress, toHistoryState } from './list-address';
import { Product } from './product';
import { StorePriceText } from './store-price-text';

/** One product in a list. The whole card opens its page. */
@Component({
  imports: [RouterLink, StorePriceText],
  selector: 'app-product-card',
  styleUrl: './product-card.css',
  template: `
    <h3>
      <a [routerLink]="['/products', product().slug]" [state]="historyState()">{{
        product().name
      }}</a>
    </h3>
    @for (store of product().stores; track store.retailerCode) {
      <p class="store">
        <span class="retailer">{{ store.retailerName }}</span>&ngsp;<app-store-price
          [store]="store"
          [unitType]="product().unitType"
          [listDate]="listDate()"
        />
      </p>
    } @empty {
      <p class="note">No store tracked yet</p>
    }
  `,
})
export class ProductCard {
  readonly product = input.required<Product>();
  /** The date the list gives for all its prices. Only a price from another day shows its own. */
  readonly listDate = input.required<string | null>();
  /** Where the product page leads back to. */
  readonly listAddress = input.required<ListAddress>();
  protected readonly historyState = computed(() => toHistoryState(this.listAddress()));
}

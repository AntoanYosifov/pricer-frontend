import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { badgeLabel } from './badge-label';
import { toPageNumber } from './page-number';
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
  protected readonly badgeLabel = badgeLabel;
}

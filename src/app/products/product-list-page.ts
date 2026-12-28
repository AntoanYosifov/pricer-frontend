import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component } from '@angular/core';
import { badgeLabel } from './badge-label';
import { injectProducts } from './product-api';

@Component({
  imports: [CurrencyPipe, DatePipe],
  selector: 'app-product-list-page',
  templateUrl: './product-list-page.html',
})
export class ProductListPage {
  protected readonly products = injectProducts();
  protected readonly badgeLabel = badgeLabel;
}

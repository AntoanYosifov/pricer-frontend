import { Component } from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive } from '@angular/router';
import { GOOD_PRICES, PRODUCT_GROUPS } from './product-groups';

/** The aisles in the header. On a narrow screen the row scrolls sideways. */
@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-product-group-nav',
  styleUrl: './product-group-nav.css',
  template: `
    <nav aria-label="Product groups">
      <ul>
        @for (link of links; track link.title) {
          <li>
            <a
              routerLink="/"
              [queryParams]="link.queryParams"
              routerLinkActive="active"
              [routerLinkActiveOptions]="exactly"
              ariaCurrentWhenActive="page"
              >{{ link.title }}</a
            >
          </li>
        }
      </ul>
    </nav>
  `,
})
export class ProductGroupNav {
  protected readonly links = [
    { title: 'All', queryParams: {} },
    { title: 'Good prices', queryParams: { group: GOOD_PRICES.key } },
    ...PRODUCT_GROUPS.map(({ key, title }) => ({ title, queryParams: { group: key } })),
  ];
  protected readonly exactly: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'exact',
    matrixParams: 'ignored',
    fragment: 'ignored',
  };
}

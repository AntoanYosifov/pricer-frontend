import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { LastProductPage } from './last-product-page';
import { ListAddress } from './list-address';
import { toPageNumber } from './page-number';
import { ProductPage } from './product';
import { injectProductPage } from './product-api';
import { ProductCard } from './product-card';
import {
  countStillLearning,
  findGroup,
  GOOD_PRICES,
  ProductSection,
  toSections,
  withGoodPrice,
} from './product-groups';

@Component({
  imports: [DatePipe, ProductCard, RouterLink],
  selector: 'app-product-list-page',
  styleUrl: './product-list-page.css',
  templateUrl: './product-list-page.html',
})
export class ProductListPage {
  /** The router fills this from ?page= in the address. */
  readonly page = input(1, { transform: toPageNumber });

  /** The router fills this from ?search= in the address. */
  readonly search = input('', { transform: toText });

  /** The router fills this from ?group= in the address. An unknown group shows everything. */
  readonly group = input('', { transform: toText });

  protected readonly productPage = injectProductPage(this.page, this.search);
  private readonly lastPage = inject(LastProductPage);
  /**
   * Keeps the old list while the next one loads, so keyboard focus and the scroll position survive. Results of a
   * search are not kept once the reader leaves it: taken for the whole catalogue, they would say false things.
   */
  private readonly shownList = linkedSignal<
    { loaded: ProductPage | undefined; isLoading: boolean; pageNumber: number; search: string },
    { page: ProductPage; search: string } | undefined
  >({
    source: () => ({
      loaded: this.productPage.hasValue() ? this.productPage.value() : undefined,
      isLoading: this.productPage.isLoading(),
      pageNumber: this.page(),
      search: this.search(),
    }),
    computation: ({ loaded, isLoading, pageNumber, search }, previous) => {
      if (loaded !== undefined) return { page: loaded, search };
      if (!isLoading) return undefined;
      const old = previous?.value;
      if (old?.search === search) return old;
      if (search !== '' && old !== undefined && old.page.products.length > 0) return old;
      const remembered = this.remembered(pageNumber, search);
      return remembered && { page: remembered, search };
    },
  });
  protected readonly shownPage = computed(() => this.shownList()?.page);
  /** The list still belongs to the search before this one. */
  protected readonly isOutdated = computed(() => {
    const shown = this.shownList();
    return shown !== undefined && shown.search !== this.search();
  });

  /** While a search loads, the list is still the one before, so its count would be wrong. */
  protected readonly searchStatus = computed(() => {
    if (this.productPage.isLoading()) return 'Searching…';
    const count = this.shownPage()?.totalProducts;
    if (count === undefined) return '';
    return count === 1 ? '1 product' : `${String(count)} products`;
  });
  /** A search looks through all groups. */
  protected readonly shownGroup = computed(() =>
    this.search() === '' ? findGroup(this.group()) : undefined,
  );
  private readonly products = computed(() => this.shownPage()?.products ?? []);
  /** The newest day with a price, or null when no product has one. */
  protected readonly listDate = computed(() =>
    this.products()
      .flatMap((product) => product.stores)
      .flatMap((store) => (store.price === null ? [] : [store.observedOn]))
      .reduce((newest, day) => ((day ?? '') > (newest ?? '') ? day : newest), null),
  );
  /** Undefined where the good prices have no place: in a search and in the other groups. */
  protected readonly goodPrices = computed(() => {
    const group = this.shownGroup();
    const hasPlace = group === undefined ? this.search() === '' : group.key === GOOD_PRICES.key;
    return hasPlace ? withGoodPrice(this.products()) : undefined;
  });
  protected readonly stillLearning = computed(() => countStillLearning(this.products()));
  protected readonly sections = computed<(ProductSection & { isOnlyOne: boolean })[]>(() => {
    const products = this.products();
    if (this.search() !== '') {
      return [{ key: 'results', title: 'Products', products, isOnlyOne: true }];
    }
    const group = this.shownGroup();
    return toSections(products)
      .filter((section) => group === undefined || section.key === group.key)
      .map((section) => ({ ...section, isOnlyOne: group !== undefined }));
  });

  /** Without what is not in use, because a history entry keeps it. */
  protected readonly listAddress = computed<ListAddress>(() => {
    const group = this.shownGroup();
    return {
      ...(this.page() > 1 ? { page: this.page() } : {}),
      ...(this.search() === '' ? {} : { search: this.search() }),
      ...(group === undefined ? {} : { group: group.key }),
    };
  });

  constructor() {
    const title = inject(Title);
    effect(() => {
      const shown = this.search() === '' ? this.shownGroup()?.title : `“${this.search()}”`;
      title.setTitle(shown === undefined ? 'Pricer' : `${shown} | Pricer`);
    });
    effect(() => {
      const loaded = this.productPage.hasValue() ? this.productPage.value() : undefined;
      // A search counts as soon as it is made: its results may still be on the way when the reader opens a product.
      if (loaded !== undefined || this.lastPage.search !== this.search()) {
        this.lastPage.value = loaded;
      }
      this.lastPage.search = this.search();
    });
  }

  /** Null leaves a part out of the address. */
  protected pageLink(pageNumber: number): {
    page: number;
    search: string | null;
    group: string | null;
  } {
    return {
      page: pageNumber,
      search: this.search() || null,
      group: this.shownGroup()?.key ?? null,
    };
  }

  private remembered(pageNumber: number, search: string): ProductPage | undefined {
    const last = this.lastPage.value;
    return last?.page === pageNumber - 1 && this.lastPage.search === search ? last : undefined;
  }
}

/** Spaces alone are nothing. */
function toText(text: unknown): string {
  // An address with two searches or groups gives a list.
  return typeof text === 'string' ? text.trim() : '';
}

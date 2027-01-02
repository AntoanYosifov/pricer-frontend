import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Badge, Product, ProductPage, StorePrice } from './product';
import { LastProductPage } from './last-product-page';
import { ProductListPage } from './product-list-page';

const NORMAL_STORE: StorePrice = {
  retailerCode: 'SPAR',
  retailerName: 'SPAR',
  url: 'https://shop.example/butter',
  price: 1.5,
  observedOn: '2026-12-26',
  badge: { type: 'NORMAL', usualPrice: 1.55, percentBelowUsual: 3.2 },
};

function butter(stores: StorePrice[]): Product {
  return { slug: 'butter', name: 'Butter', category: 'Milchprodukte', unitType: 'WEIGHT', stores };
}

describe('ProductListPage', () => {
  let fixture: ComponentFixture<ProductListPage>;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProductListPage);
    page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify({ ignoreCancelled: true });
    vi.restoreAllMocks();
  });

  /** One full answer: the first page of one, unless a test says otherwise. */
  async function answerWith(
    products: Product[],
    overrides: Partial<ProductPage> = {},
  ): Promise<string> {
    const body: ProductPage = {
      products,
      page: 0,
      size: 20,
      totalProducts: products.length,
      totalPages: products.length > 0 ? 1 : 0,
      ...overrides,
    };
    http.expectOne(`/api/products?page=${String(body.page)}&size=100`).flush(body);
    await fixture.whenStable();
    return shownText();
  }

  function shownText(): string {
    return page.textContent.replace(/\s+/g, ' ');
  }

  function pageLinks(): (string | null)[][] {
    return [...page.querySelectorAll('nav a')].map((link) => [
      link.textContent,
      link.getAttribute('href'),
    ]);
  }

  it('says it is loading until the answer arrives', async () => {
    expect(page.querySelector('[role=status]')?.textContent).toContain('Loading');

    await answerWith([]);

    expect(page.querySelector('[role=status]')).toBeNull();
  });

  it('shows price, date, badge and a link to the shop', async () => {
    const text = await answerWith([butter([NORMAL_STORE])]);

    expect(text).toContain('Butter');
    expect(text).toContain('€1.50 on 26 Dec 2026');
    expect(text).toContain('Around its normal price');
    expect(page.querySelector<HTMLAnchorElement>('p a')?.href).toBe('https://shop.example/butter');
  });

  it('links the name to the details of that product', async () => {
    await answerWith([butter([NORMAL_STORE]), { ...butter([]), slug: 'milk', name: 'Milch' }]);

    const links = [...page.querySelectorAll('h2 a')];
    expect(links.map((link) => [link.textContent.trim(), link.getAttribute('href')])).toEqual([
      ['Butter', '/products/butter'],
      ['Milch', '/products/milk'],
    ]);
  });

  it('shows every product and store with its own values', async () => {
    const billa: StorePrice = {
      retailerCode: 'BILLA',
      retailerName: 'BILLA',
      url: 'https://billa.example/butter',
      price: 1.79,
      observedOn: '2026-12-25',
      badge: { type: 'HIGHER_THAN_USUAL', usualPrice: 1.5, percentBelowUsual: -19.3 },
    };
    const milk = { ...butter([{ ...NORMAL_STORE, price: 0.99 }]), slug: 'milk', name: 'Milch' };

    const text = await answerWith([butter([NORMAL_STORE, billa]), milk]);

    expect(text).toContain('SPAR €1.50 on 26 Dec 2026 Around its normal price');
    expect(text).toContain('BILLA €1.79 on 25 Dec 2026 Higher than usual');
    expect(text).toContain('Milch');
    expect(text).toContain('€0.99');
    expect([...page.querySelectorAll<HTMLAnchorElement>('p a')].map((link) => link.href)).toEqual([
      'https://shop.example/butter',
      'https://billa.example/butter',
      'https://shop.example/butter',
    ]);
  });

  it('shows an old price without calling it missing', async () => {
    const badge: Badge = { type: 'NO_CURRENT_PRICE', usualPrice: null, percentBelowUsual: null };

    const text = await answerWith([butter([{ ...NORMAL_STORE, observedOn: '2026-10-05', badge }])]);

    expect(text).toContain("€1.50 on 5 Oct 2026 Can't judge this price");
  });

  it('shows a stored price of zero as it is', async () => {
    expect(await answerWith([butter([{ ...NORMAL_STORE, price: 0 }])])).toContain('€0.00');
  });

  it('shows a store without a link', async () => {
    const text = await answerWith([butter([{ ...NORMAL_STORE, url: null }])]);

    expect(text).toContain('SPAR €1.50');
    expect(page.querySelector('p a')).toBeNull();
  });

  it('never shows a missing price as zero', async () => {
    const text = await answerWith([butter([{ ...NORMAL_STORE, price: null }])]);

    expect(text).toContain('Unavailable on 26 Dec 2026');
    expect(text).not.toContain('€');
  });

  it('says when there is no recent price', async () => {
    const text = await answerWith([butter([{ ...NORMAL_STORE, price: null, observedOn: null }])]);

    expect(text).toContain('No recent price');
  });

  it('keeps a product that no store sells yet', async () => {
    expect(await answerWith([butter([])])).toContain('No store tracked yet');
  });

  it('says when there are no products', async () => {
    expect(await answerWith([])).toContain('No products yet');
  });

  it('shows an error and loads again on request', async () => {
    http
      .expectOne('/api/products?page=0&size=100')
      .flush('down', { status: 502, statusText: 'Bad Gateway' });
    await fixture.whenStable();
    expect(page.querySelector('[role=alert]')?.textContent).toContain('could not be loaded');

    page.querySelector('button')?.click();
    fixture.detectChanges();
    expect(page.querySelector('[role=alert]')).toBeNull();
    expect(page.querySelector('[role=status]')?.textContent).toContain('Loading');

    expect(await answerWith([butter([NORMAL_STORE])])).toContain('Butter');
  });

  describe('with a search', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('search', ' milch ');
      fixture.detectChanges();
    });

    async function answerSearchWith(products: Product[], totalPages = 1): Promise<string> {
      http.expectOne('/api/products?page=0&size=100&search=milch').flush({
        products,
        page: 0,
        size: 100,
        totalProducts: products.length,
        totalPages,
      });
      await fixture.whenStable();
      return shownText();
    }

    it('asks the backend and says what was found', async () => {
      const text = await answerSearchWith([{ ...butter([]), name: 'Vollmilch' }]);

      expect(page.querySelector('h1')?.textContent).toBe('Results for “milch”');
      expect(text).toContain('1 product ');
      expect(text).toContain('Vollmilch');
    });

    it('claims no count before the answer is there', async () => {
      await answerSearchWith([butter([]), { ...butter([]), slug: 'milk' }]);
      fixture.componentRef.setInput('search', 'käse');
      fixture.detectChanges();

      expect(page.querySelector('[role=status]')?.textContent).toBe('Searching…');
      expect(shownText()).not.toContain('2 products');
      expect(TestBed.inject(LastProductPage).search).toBe('käse');

      http
        .expectOne((request) => request.params.get('search') === 'käse')
        .flush({ products: [butter([])], page: 0, size: 100, totalProducts: 1, totalPages: 1 });
      await fixture.whenStable();
      expect(page.querySelector('[role=status]')?.textContent.trim()).toBe('1 product');
    });

    it('keeps the search on the way back from a later page', async () => {
      fixture.componentRef.setInput('page', '2');
      fixture.detectChanges();
      const second = { page: 1, size: 100, totalProducts: 101, totalPages: 2 };
      http
        .expectOne('/api/products?page=1&size=100&search=milch')
        .flush({ ...second, products: [butter([])] });
      await fixture.whenStable();
      expect(pageLinks()).toEqual([['Previous', '/?page=1&search=milch']]);

      fixture.componentRef.setInput('page', '3');
      fixture.detectChanges();
      http
        .expectOne('/api/products?page=2&size=100&search=milch')
        .flush({ ...second, page: 2, products: [] });
      await fixture.whenStable();
      expect(page.querySelector('li a')?.getAttribute('href')).toBe('/?search=milch');
    });

    it('offers all products when nothing was found', async () => {
      const text = await answerSearchWith([]);

      expect(text).toContain('0 products');
      expect(text).toContain('Nothing found');
      expect(page.querySelector('li a')?.getAttribute('href')).toBe('/');
    });

    it('keeps the search on the way to the next page', async () => {
      await answerSearchWith([butter([])], 2);

      expect(pageLinks()).toEqual([['Next', '/?page=2&search=milch']]);
    });

    it('does not show its results as the full list when the reader comes back', async () => {
      await answerSearchWith([butter([])]);

      comeBackTo('1');

      expect(shownText()).not.toContain('Butter');
      const open = http
        .match('/api/products?page=0&size=100')
        .filter((request) => !request.cancelled);
      expect(open).toHaveLength(1);
      open[0]?.flush({ products: [], page: 0, size: 100, totalProducts: 0, totalPages: 0 });
    });
  });

  it('treats an address with two searches as one without', async () => {
    fixture.componentRef.setInput('search', ['milch', 'butter']);
    fixture.detectChanges();

    expect(await answerWith([butter([])])).toContain('Is now a good time to buy?');
  });

  it('needs no page links when everything fits on one page', async () => {
    await answerWith([butter([])]);

    expect(page.querySelector('nav')).toBeNull();
  });

  it('links to the next page from the first one', async () => {
    const text = await answerWith([butter([])], { totalProducts: 50, totalPages: 3 });

    expect(text).toContain('Page 1 of 3 (50 products)');
    expect(pageLinks()).toEqual([['Next', '/?page=2']]);
  });

  it('drops the answer for a page the reader has already left', async () => {
    const firstPage = http.expectOne('/api/products?page=0&size=100');

    fixture.componentRef.setInput('page', '2');
    fixture.detectChanges();

    expect(firstPage.cancelled).toBe(true);
    await answerWith([butter([])], { page: 1, totalProducts: 21, totalPages: 2 });
  });

  it('links both ways from a page in the middle', async () => {
    fixture.componentRef.setInput('page', '2');
    fixture.detectChanges();

    const text = await answerWith([butter([])], { page: 1, totalProducts: 50, totalPages: 3 });

    expect(text).toContain('Page 2 of 3');
    expect(pageLinks()).toEqual([
      ['Previous', '/?page=1'],
      ['Next', '/?page=3'],
    ]);
  });

  it('has no next page after the last one', async () => {
    fixture.componentRef.setInput('page', '3');
    fixture.detectChanges();

    await answerWith([butter([])], { page: 2, totalProducts: 50, totalPages: 3 });

    expect(pageLinks()).toEqual([['Previous', '/?page=2']]);
  });

  it('leads back from a page that does not exist', async () => {
    fixture.componentRef.setInput('page', '9');
    fixture.detectChanges();

    const text = await answerWith([], { page: 8, totalProducts: 50, totalPages: 3 });

    expect(text).toContain("This page doesn't exist");
    expect(page.querySelector('a')?.getAttribute('href')).toBe('/');
    expect(page.querySelector('nav')).toBeNull();
  });

  it('has no next page after a last page that is full', async () => {
    fixture.componentRef.setInput('page', '2');
    fixture.detectChanges();
    const fullPage = Array.from({ length: 20 }, (_, i) => ({
      ...butter([]),
      slug: `product-${String(i)}`,
    }));

    await answerWith(fullPage, { page: 1, totalProducts: 40, totalPages: 2 });

    expect(pageLinks()).toEqual([['Previous', '/?page=1']]);
  });

  it('says that an empty catalogue is empty, on every page', async () => {
    fixture.componentRef.setInput('page', '2');
    fixture.detectChanges();

    expect(await answerWith([], { page: 1 })).toContain('No products yet');
  });

  it('keeps the list and the focused link while the next page loads', async () => {
    await answerWith([butter([])], { totalProducts: 50, totalPages: 3 });
    const next = page.querySelector('nav a');

    fixture.componentRef.setInput('page', '2');
    fixture.detectChanges();

    expect(shownText()).toContain('Loading prices…');
    expect(shownText()).toContain('Butter');
    expect(shownText()).toContain('Page 1 of 3');

    const milk = { ...butter([]), slug: 'milk', name: 'Milch' };
    const text = await answerWith([milk], { page: 1, totalProducts: 50, totalPages: 3 });

    expect(text).toContain('Milch');
    expect(text).not.toContain('Butter');
    expect(text).not.toContain('Loading');
    expect([...page.querySelectorAll('nav a')]).toContain(next);
  });

  /** The reader opens a product and comes back: the router builds the list anew. */
  function comeBackTo(pageNumber: string): void {
    fixture.destroy();
    fixture = TestBed.createComponent(ProductListPage);
    page = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('page', pageNumber);
    fixture.detectChanges();
  }

  it('shows the last list at once when the reader comes back, then the new prices', async () => {
    await answerWith([butter([NORMAL_STORE])]);

    comeBackTo('1');

    expect(shownText()).toContain('€1.50');
    expect(shownText()).toContain('Loading prices…');
    const text = await answerWith([butter([{ ...NORMAL_STORE, price: 1.2 }])]);
    expect(text).toContain('€1.20');
    expect(text).not.toContain('€1.50');
  });

  it('does not show the last list under the address of another page', async () => {
    await answerWith([butter([])], { totalProducts: 21, totalPages: 2 });

    comeBackTo('2');

    expect(shownText()).not.toContain('Butter');
    await answerWith([butter([])], { page: 1, totalProducts: 21, totalPages: 2 });
  });

  it('does not leave the remembered list there when loading it again fails', async () => {
    await answerWith([butter([])]);
    comeBackTo('1');

    http
      .expectOne('/api/products?page=0&size=100')
      .flush('down', { status: 502, statusText: 'Bad Gateway' });
    await fixture.whenStable();

    expect(shownText()).toContain('could not be loaded');
    expect(shownText()).not.toContain('Butter');
  });

  it('does not leave the old list under the address of a page that failed', async () => {
    await answerWith([butter([])], { totalProducts: 50, totalPages: 3 });
    fixture.componentRef.setInput('page', '2');
    fixture.detectChanges();

    http
      .expectOne('/api/products?page=1&size=100')
      .flush('down', { status: 502, statusText: 'Bad Gateway' });
    await fixture.whenStable();

    expect(shownText()).toContain('could not be loaded');
    expect(shownText()).not.toContain('Butter');
  });

  it.each([[[]], [{}], [null], [{ products: [] }]])(
    'shows the error state when the answer is %j and not a page',
    async (body) => {
      vi.spyOn(console, 'error').mockReturnValue();
      http.expectOne('/api/products?page=0&size=100').flush(body);
      await fixture.whenStable();

      expect(shownText()).toContain('could not be loaded');
    },
  );

  it('shows the error state when a field inside a product was renamed', async () => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    const { stores, ...rest } = butter([NORMAL_STORE]);
    http.expectOne('/api/products?page=0&size=100').flush({
      products: [{ ...rest, shops: stores }],
      page: 0,
      size: 20,
      totalProducts: 1,
      totalPages: 1,
    });
    await fixture.whenStable();

    expect(shownText()).toContain('could not be loaded');
    expect(shownText()).not.toContain('No store tracked yet');
    expect(String(logged.mock.calls[0]?.[0])).toContain('answer.products[0].stores is missing');
  });
});

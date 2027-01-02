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
  unitPrice: null,
  observedOn: '2026-12-26',
  badge: { type: 'NORMAL', usualPrice: 1.55, percentBelowUsual: 3.2 },
};

function butter(stores: StorePrice[]): Product {
  return { slug: 'butter', name: 'Butter', category: 'butter', unitType: 'WEIGHT', stores };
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

  it('shows the price and the badge, and the date once for the whole list', async () => {
    const text = await answerWith([butter([NORMAL_STORE])]);

    expect(text).toContain('Butter');
    expect(text).toContain('Prices from 26 Dec 2026');
    expect(text).toContain('€1.50 Around its normal price');
    expect(text).not.toContain('on 26 Dec 2026');
  });

  it.each([
    ['WEIGHT', '€1.50 €7.64 per kg Around its normal price'],
    ['VOLUME', '€1.50 €7.64 per litre Around its normal price'],
    ['PIECE', '€1.50 €7.64 each Around its normal price'],
  ] as const)('compares pack sizes for %s', async (unitType, shown) => {
    const store = { ...NORMAL_STORE, unitPrice: 7.64 };

    expect(await answerWith([{ ...butter([store]), unitType }])).toContain(shown);
  });

  it('shows no second price for a unit the backend adds later', async () => {
    const product = { ...butter([{ ...NORMAL_STORE, unitPrice: 7.64 }]), unitType: 'LENGTH' };

    expect(await answerWith([product as unknown as Product])).not.toContain('7.64');
  });

  it('links the name to the details of that product', async () => {
    await answerWith([butter([NORMAL_STORE]), { ...butter([]), slug: 'milk', name: 'Milch' }]);

    const links = [...page.querySelectorAll('h3 a')];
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
      unitPrice: null,
      observedOn: '2026-12-25',
      badge: { type: 'HIGHER_THAN_USUAL', usualPrice: 1.5, percentBelowUsual: -19.3 },
    };
    const milk = { ...butter([{ ...NORMAL_STORE, price: 0.99 }]), slug: 'milk', name: 'Milch' };

    const text = await answerWith([butter([NORMAL_STORE, billa]), milk]);

    expect(text).toContain('SPAR €1.50 Around its normal price');
    expect(text).toContain('BILLA €1.79 on 25 Dec 2026 19% above usual');
    expect(text).toContain('Milch');
    expect(text).toContain('€0.99');
  });

  it('shows an old price without calling it missing', async () => {
    const badge: Badge = { type: 'NO_CURRENT_PRICE', usualPrice: null, percentBelowUsual: null };

    const text = await answerWith([butter([{ ...NORMAL_STORE, observedOn: '2026-10-05', badge }])]);

    expect(text).toContain('Prices from 5 Oct 2026');
    expect(text).toContain("€1.50 Can't judge this price");
  });

  it('shows a stored price of zero as it is', async () => {
    expect(await answerWith([butter([{ ...NORMAL_STORE, price: 0 }])])).toContain('€0.00');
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

  describe('groups', () => {
    const badge = (type: Badge['type']): Badge => ({
      type,
      usualPrice: null,
      percentBelowUsual: null,
    });
    const apples = { ...butter([NORMAL_STORE]), slug: 'apples', name: 'Äpfel', category: 'obst' };
    const cheapCoffee = {
      ...butter([{ ...NORMAL_STORE, badge: badge('GOOD_PRICE') }]),
      slug: 'coffee',
      name: 'Kaffee',
      category: 'kaffee',
    };

    /** Each section as its heading and the products below it. */
    function shownSections(): string[] {
      return [...page.querySelectorAll('section')].map((section) =>
        [
          section.querySelector('h2')?.textContent.replace(/\s+/g, ' ').trim(),
          ...[...section.querySelectorAll('h3')].map((name) => name.textContent.trim()),
        ].join(': '),
      );
    }

    function show(group: unknown): void {
      fixture.componentRef.setInput('group', group);
      fixture.detectChanges();
    }

    it('shows good prices first, then every product under its group', async () => {
      await answerWith([apples, butter([NORMAL_STORE]), cheapCoffee]);

      expect(shownSections()).toEqual([
        'Good prices right now: Kaffee',
        'Fruit and vegetables 1: Äpfel',
        'Dairy and eggs 1: Butter',
        'Drinks 1: Kaffee',
      ]);
      for (const section of page.querySelectorAll('section')) {
        expect(section.getAttribute('aria-labelledby')).toBe(section.querySelector('h2')?.id);
      }
    });

    it('says when no price is good and how many it cannot judge yet', async () => {
      const learning = { ...NORMAL_STORE, badge: badge('STILL_LEARNING') };

      const text = await answerWith([apples, butter([learning])]);

      expect(text).toContain('No unusually good prices right now.');
      expect(text).toContain("For 1 of 2 products we haven't collected enough prices");
    });

    it('does not mention waiting when every product can be judged', async () => {
      expect(await answerWith([apples])).not.toContain("haven't collected");
    });

    it('shows one group alone, without the good prices', async () => {
      show('dairy-eggs');

      await answerWith([apples, butter([NORMAL_STORE]), cheapCoffee]);

      expect(page.querySelector('h1')?.textContent).toBe('Dairy and eggs');
      expect(shownSections()).toEqual(['Dairy and eggs 1: Butter']);
    });

    it('shows the good prices alone', async () => {
      show('good-prices');

      await answerWith([apples, cheapCoffee]);

      expect(page.querySelector('h1')?.textContent).toBe('Good prices right now');
      expect(shownSections()).toEqual(['Good prices right now: Kaffee']);
      expect(shownText()).not.toContain('No products in this group');
      expect(shownText()).not.toContain('on 26 Dec 2026');
      expect(page.querySelector('h2')?.className).toBe('hidden-label');
    });

    it('offers all products when a group has none', async () => {
      show('frozen');

      expect(await answerWith([apples])).toContain('No products in this group yet.');
      expect(page.querySelector('.message a')?.getAttribute('href')).toBe('/');
    });

    it.each(['no-such-group', ['dairy-eggs', 'frozen']])(
      'shows everything for an address with the group %j',
      async (group) => {
        show(group);

        await answerWith([apples, butter([NORMAL_STORE])]);

        expect(page.querySelector('h1')?.textContent).toBe('Is now a good time to buy?');
        expect(shownSections()).toHaveLength(3);
      },
    );

    it('searches through all groups', async () => {
      show('dairy-eggs');
      fixture.componentRef.setInput('search', 'a');
      fixture.detectChanges();
      http
        .expectOne((request) => request.params.get('search') === 'a')
        .flush({ products: [apples], page: 0, size: 100, totalProducts: 1, totalPages: 1 });
      http.match(() => true);
      await fixture.whenStable();

      expect(shownSections()).toEqual(['Products 1: Äpfel']);
    });

    it.each([
      ['a group', 'frozen', [apples]],
      ['the front page', '', [apples]],
      ['the front page after finding nothing', '', []],
    ])(
      'says nothing about all products on the way from a search to %s',
      async (_, group, found) => {
        fixture.componentRef.setInput('search', 'a');
        fixture.detectChanges();
        http
          .expectOne((request) => request.params.get('search') === 'a')
          .flush({
            products: found,
            page: 0,
            size: 100,
            totalProducts: found.length,
            totalPages: found.length,
          });
        await fixture.whenStable();

        fixture.componentRef.setInput('search', '');
        show(group);

        expect(page.querySelectorAll('section, .message')).toHaveLength(0);
        expect(shownText()).toContain('Loading prices…');
        const open = http
          .match('/api/products?page=0&size=100')
          .filter((request) => !request.cancelled);
        open[0]?.flush({ products: [], page: 0, size: 100, totalProducts: 0, totalPages: 0 });
      },
    );

    it('names the group or the search in the title of the tab', async () => {
      await answerWith([apples]);
      expect(document.title).toBe('Pricer');

      show('drinks');
      expect(document.title).toBe('Drinks | Pricer');

      fixture.componentRef.setInput('search', 'milch');
      fixture.detectChanges();
      expect(document.title).toBe('“milch” | Pricer');
      http.match(() => true);
    });

    it('leads from a page that does not exist back to the group', async () => {
      fixture.componentRef.setInput('page', '9');
      show('drinks');

      await answerWith([], { page: 8, totalProducts: 50, totalPages: 1 });

      expect(page.querySelector('.message a')?.getAttribute('href')).toBe('/?group=drinks');
    });

    it('ignores a newer day on which a product was unavailable', async () => {
      const unavailable = { ...NORMAL_STORE, price: null, observedOn: '2026-12-27' };

      expect(await answerWith([apples, butter([unavailable])])).toContain(
        'Prices from 26 Dec 2026',
      );
    });

    it('keeps the full list when the reader clears the search before it was answered', async () => {
      await answerWith([butter([NORMAL_STORE])]);

      fixture.componentRef.setInput('search', 'm');
      fixture.detectChanges();
      fixture.componentRef.setInput('search', '');
      fixture.detectChanges();

      expect(shownText()).toContain('Butter');
      http.match(() => true);
    });

    it('keeps the group on the way to the next page', async () => {
      show('dairy-eggs');
      await answerWith([butter([NORMAL_STORE])], { totalProducts: 101, totalPages: 2 });

      expect(pageLinks()).toEqual([['Next', '/?page=2&group=dairy-eggs']]);
    });

    it('gives the newest date for the list and its own to an older price', async () => {
      const older = { ...NORMAL_STORE, observedOn: '2026-12-24' };

      const text = await answerWith([apples, butter([older])]);

      expect(text).toContain('Prices from 26 Dec 2026');
      expect(text).toContain('€1.50 on 24 Dec 2026 Around');
    });

    it('gives no date when there is none', async () => {
      const text = await answerWith([butter([{ ...NORMAL_STORE, price: null, observedOn: null }])]);

      expect(text).not.toContain('Prices from');
    });
  });

  describe('with a search', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('search', ' milch ');
      fixture.detectChanges();
    });

    async function answerSearchWith(
      products: Product[],
      totalPages = 1,
      totalProducts = products.length,
    ): Promise<string> {
      http.expectOne('/api/products?page=0&size=100&search=milch').flush({
        products,
        page: 0,
        size: 100,
        totalProducts,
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

      const status = page.querySelector('[role=status]');
      expect(status?.textContent).toBe('Searching…');
      expect(page.querySelector('section')?.className).toBe('outdated');
      expect(shownText()).not.toContain('2 products');
      expect(TestBed.inject(LastProductPage).search).toBe('käse');

      http
        .expectOne((request) => request.params.get('search') === 'käse')
        .flush({ products: [butter([])], page: 0, size: 100, totalProducts: 1, totalPages: 1 });
      await fixture.whenStable();
      expect(page.querySelector('[role=status]')).toBe(status);
      expect(status?.textContent).toBe('1 product');
      expect(page.querySelector('section')?.className).toBe('');
    });

    it('counts all results, not only those on the page', async () => {
      const text = await answerSearchWith([butter([])], 2, 137);

      expect(text).toContain('137 products');
    });

    it('offers no page links of the last search while the next one loads', async () => {
      await answerSearchWith([butter([])], 2);
      expect(pageLinks()).not.toEqual([]);

      fixture.componentRef.setInput('search', 'käse');
      fixture.detectChanges();

      expect(shownText()).toContain('Butter');
      expect(pageLinks()).toEqual([]);
      http.match(() => true);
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
      expect(page.querySelector('.message a')?.getAttribute('href')).toBe('/?search=milch');
    });

    it('offers all products when nothing was found', async () => {
      const text = await answerSearchWith([]);

      expect(text).toContain('0 products');
      expect(text).toContain('Nothing found');
      expect(page.querySelector('.message a')?.getAttribute('href')).toBe('/');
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

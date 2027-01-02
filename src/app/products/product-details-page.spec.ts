import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LastProductPage } from './last-product-page';
import { NationalTrend, ProductDetails, StoreDetails } from './product';
import { ProductDetailsPage } from './product-details-page';

const SPAR: StoreDetails = {
  retailerCode: 'spar',
  retailerName: 'SPAR',
  url: 'https://shop.example/butter',
  price: 1.5,
  observedOn: '2026-12-26',
  badge: { type: 'GOOD_PRICE', usualPrice: 1.9, percentBelowUsual: 21.1 },
  history: [
    { observedOn: '2026-12-23', price: 1.9, onPromotion: false },
    { observedOn: '2026-12-24', price: 1.9, onPromotion: false },
    { observedOn: '2026-12-25', price: null, onPromotion: null },
    { observedOn: '2026-12-26', price: 1.5, onPromotion: true },
  ],
};

const NO_TREND: NationalTrend = {
  group: null,
  latestMonth: null,
  percentVsYearAgo: null,
  baseYear: 2020,
  months: [],
  source: {
    text: 'Source',
    url: 'https://s.example',
    license: 'L',
    licenseUrl: 'https://l.example',
    note: 'Note',
  },
};

describe('ProductDetailsPage', () => {
  let fixture: ComponentFixture<ProductDetailsPage>;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProductDetailsPage);
    page = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('slug', 's-budget-butter');
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  async function answerWith(stores: StoreDetails[]): Promise<string> {
    const body: ProductDetails = {
      slug: 's-budget-butter',
      name: 'Butter',
      category: 'milch',
      unitType: 'WEIGHT',
      stores,
    };
    http.expectOne('/api/products/s-budget-butter').flush(body);
    (await nationalTrendRequest()).flush(NO_TREND);
    await fixture.whenStable();
    return textOf(page);
  }

  /** The page only asks for the trend once it knows the product. */
  function nationalTrendRequest(): Promise<TestRequest> {
    return vi.waitFor(() => http.expectOne('/api/products/s-budget-butter/national-trend'));
  }

  async function failWith(status: number): Promise<void> {
    http.expectOne('/api/products/s-budget-butter').flush(null, { status, statusText: 'Failed' });
    await fixture.whenStable();
  }

  function textOf(element: Element): string {
    return element.textContent.replace(/\s+/g, ' ').trim();
  }

  function historyRows(table: Element | null): string[][] {
    return [...(table?.querySelectorAll('tbody tr') ?? [])].map((row) =>
      [...row.querySelectorAll('td')].map(textOf),
    );
  }

  it('says it is loading, and always leads back to the list', async () => {
    expect(textOf(page)).toContain('Loading prices…');
    expect(page.querySelector('a')?.getAttribute('href')).toBe('/');

    expect(await answerWith([SPAR])).not.toContain('Loading');
    expect(page.querySelector('a')?.getAttribute('href')).toBe('/');
  });

  it('shows the name, latest price, badge, usual price and shop link', async () => {
    const text = await answerWith([SPAR]);

    expect(page.querySelector('h1')?.textContent).toBe('Butter');
    expect(text).toContain('€1.50 on 26 Dec 2026 Good price, 21% below usual Usual price: €1.90');
    expect(page.querySelector('section a')?.getAttribute('href')).toBe(
      'https://shop.example/butter',
    );
  });

  it('shows the history, newest first, with unavailable days and unknown promotions', async () => {
    await answerWith([SPAR]);

    expect(historyRows(page.querySelector('table'))).toEqual([
      ['26 Dec 2026', '€1.50', 'Yes'],
      ['25 Dec 2026', 'Unavailable', 'Unknown'],
      ['23 Dec 2026 to 24 Dec 2026', '€1.90', 'No'],
    ]);
  });

  it('draws the chart with the usual price of the store', async () => {
    await answerWith([SPAR]);

    const chart = page.querySelector('app-price-chart');
    expect(chart?.querySelectorAll('.bar')).toHaveLength(3);
    expect(chart?.textContent).toContain('€1.90');
    expect(chart?.querySelector('.usual')).not.toBeNull();
    expect(chart?.querySelector('input')?.getAttribute('aria-label')).toContain('SPAR');
  });

  it('says so when there are too few prices for a chart', async () => {
    const text = await answerWith([{ ...SPAR, history: SPAR.history.slice(-1) }]);

    expect(page.querySelector('app-price-chart')).toBeNull();
    expect(text).toContain('too few prices for a chart');
  });

  it('shows each store with its own values', async () => {
    const billa: StoreDetails = {
      retailerCode: 'billa',
      retailerName: 'BILLA',
      url: 'https://billa.example/butter',
      price: 1.79,
      observedOn: '2026-12-24',
      badge: { type: 'HIGHER_THAN_USUAL', usualPrice: 1.45, percentBelowUsual: -23.4 },
      history: [{ observedOn: '2026-12-24', price: 1.79, onPromotion: false }],
    };

    await answerWith([SPAR, billa]);

    const [spar, second] = [...page.querySelectorAll('section')].map(textOf);
    expect(spar).toContain('SPAR €1.50 on 26 Dec 2026 Good price, 21% below usual');
    expect(spar).toContain('Usual price: €1.90 See it at SPAR Price history at SPAR');
    expect(second).toContain('BILLA €1.79 on 24 Dec 2026 23% above usual Usual price: €1.45');
    expect(second).toContain('See it at BILLA Price history at BILLA');
    const links = [...page.querySelectorAll('section a')].map((link) => link.getAttribute('href'));
    expect(links).toEqual(['https://shop.example/butter', 'https://billa.example/butter']);
    expect(historyRows(page.querySelectorAll('table')[1] ?? null)).toEqual([
      ['24 Dec 2026', '€1.79', 'No'],
    ]);
  });

  it('says where the table starts, so the oldest price is not taken for a new one', async () => {
    expect(await answerWith([SPAR])).toContain(
      'The table starts on 23 Dec 2026. The oldest price may have started earlier.',
    );
  });

  it('keeps the prices and the badge when the national trend fails', async () => {
    http.expectOne('/api/products/s-budget-butter').flush({
      slug: 's-budget-butter',
      name: 'Butter',
      category: 'milch',
      unitType: 'WEIGHT',
      stores: [SPAR],
    });
    (await nationalTrendRequest()).flush(null, { status: 500, statusText: 'Failed' });
    await fixture.whenStable();

    const text = textOf(page);
    expect(text).toContain('€1.50 on 26 Dec 2026 Good price, 21% below usual');
    expect(page.querySelector('app-price-chart')).not.toBeNull();
    expect(text).toContain('The national price trend could not be loaded.');
    expect(page.querySelector('[role=alert]')).toBeNull();
  });

  it('puts the product into the title of the browser tab', async () => {
    expect(document.title).toBe('Pricer');

    await answerWith([SPAR]);

    expect(document.title).toBe('Butter | Pricer');
  });

  it.each([
    [0, '/'],
    [1, '/?page=2'],
  ])('leads back to the page of the list the reader came from (%i)', async (listPage, href) => {
    await answerWith([]);
    TestBed.inject(LastProductPage).value = {
      products: [],
      page: listPage,
      size: 20,
      totalProducts: 50,
      totalPages: 3,
    };

    const next = TestBed.createComponent(ProductDetailsPage);
    next.componentRef.setInput('slug', 'milk');
    next.detectChanges();

    expect((next.nativeElement as HTMLElement).querySelector('a')?.getAttribute('href')).toBe(href);
    http.expectOne('/api/products/milk');
  });

  it('leads to all products when the reader came from no list', async () => {
    await answerWith([]);

    const back = page.querySelector('a');
    expect(back?.textContent).toBe('All products');
    expect(back?.getAttribute('href')).toBe('/');
  });

  it('leads back to the group the reader came from', async () => {
    await answerWith([]);
    TestBed.inject(LastProductPage).group = { key: 'dairy-eggs', title: 'Dairy and eggs' };

    const next = TestBed.createComponent(ProductDetailsPage);
    next.componentRef.setInput('slug', 'milk');
    next.detectChanges();

    const back = (next.nativeElement as HTMLElement).querySelector('a');
    expect(back?.textContent).toBe('Dairy and eggs');
    expect(back?.getAttribute('href')).toBe('/?group=dairy-eggs');
    http.expectOne('/api/products/milk');
  });

  it('leads back to the results the reader came from', async () => {
    await answerWith([]);
    const last = TestBed.inject(LastProductPage);
    last.search = 'milch';
    last.value = { products: [], page: 1, size: 100, totalProducts: 101, totalPages: 2 };

    const next = TestBed.createComponent(ProductDetailsPage);
    next.componentRef.setInput('slug', 'milk');
    next.detectChanges();

    const back = (next.nativeElement as HTMLElement).querySelector('a');
    expect(back?.textContent).toBe('Back to the results');
    expect(back?.getAttribute('href')).toBe('/?page=2&search=milch');
    http.expectOne('/api/products/milk');
  });

  it('leaves out what a store does not have', async () => {
    const text = await answerWith([
      {
        ...SPAR,
        url: null,
        price: null,
        observedOn: null,
        badge: { type: 'NO_CURRENT_PRICE', usualPrice: null, percentBelowUsual: null },
        history: [],
      },
    ]);

    expect(text).toContain('No recent price');
    expect(text).toContain('No recent prices recorded.');
    expect(text).not.toContain('Usual price');
    expect(page.querySelector('section a')).toBeNull();
    expect(page.querySelector('table')).toBeNull();
  });

  it('keeps a product that no store sells yet', async () => {
    expect(await answerWith([])).toContain('No store tracked yet');
  });

  it('says that it does not know a product, without offering to try again', async () => {
    await failWith(404);

    expect(page.querySelector('[role=alert]')?.textContent).toContain("don't know this product");
    expect(page.querySelector('button')).toBeNull();
    expect(page.querySelector('h1')).not.toBeNull();
  });

  it('shows an error and loads again on request', async () => {
    await failWith(502);
    expect(page.querySelector('[role=alert]')?.textContent).toContain('could not be loaded');

    page.querySelector('button')?.click();
    fixture.detectChanges();

    expect(textOf(page)).toContain('Loading prices…');
    expect(await answerWith([SPAR])).toContain('€1.50');
  });

  it('shows the error state and logs the field when the answer has another shape', async () => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    const { history, ...rest } = SPAR;
    http.expectOne('/api/products/s-budget-butter').flush({
      slug: 's-budget-butter',
      name: 'Butter',
      category: 'milch',
      unitType: 'WEIGHT',
      stores: [{ ...rest, prices: history }],
    });
    await fixture.whenStable();

    expect(textOf(page)).toContain('could not be loaded');
    expect(String(logged.mock.calls[0]?.[0])).toContain('answer.stores[0].history is missing');
  });

  it('keeps a strange name in the address inside the product path', async () => {
    await answerWith([]);

    fixture.componentRef.setInput('slug', 'a/b?c');
    fixture.detectChanges();

    http.expectOne('/api/products/a%2Fb%3Fc').flush(null, { status: 404, statusText: 'Not Found' });
  });
});

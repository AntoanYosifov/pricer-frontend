import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Badge, Product, StorePrice } from './product';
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
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProductListPage);
    page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  async function answerWith(products: Product[]): Promise<string> {
    http.expectOne('/api/products').flush(products);
    await fixture.whenStable();
    return page.textContent.replace(/\s+/g, ' ');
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
    expect(page.querySelector('a')?.href).toBe('https://shop.example/butter');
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
    expect([...page.querySelectorAll('a')].map((link) => link.href)).toEqual([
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
    expect(page.querySelector('a')).toBeNull();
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
    http.expectOne('/api/products').flush('down', { status: 502, statusText: 'Bad Gateway' });
    await fixture.whenStable();
    expect(page.querySelector('[role=alert]')?.textContent).toContain('could not be loaded');

    page.querySelector('button')?.click();
    fixture.detectChanges();
    expect(page.querySelector('[role=alert]')).toBeNull();
    expect(page.querySelector('[role=status]')?.textContent).toContain('Loading');

    expect(await answerWith([butter([NORMAL_STORE])])).toContain('Butter');
  });
});

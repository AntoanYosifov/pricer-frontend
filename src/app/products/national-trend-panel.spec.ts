import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NationalTrendPanel } from './national-trend-panel';
import { NationalTrend } from './product';

const TREND: NationalTrend = {
  group: { code: '01152', name: 'Butter und andere Fettstoffe aus der Milch' },
  latestMonth: '2026-11',
  percentVsYearAgo: -11.7,
  baseYear: 2020,
  months: [
    { month: '2025-11', index: 147.28 },
    { month: '2026-10', index: 131.2 },
    { month: '2026-11', index: 130.05 },
  ],
  source: {
    text: 'Datenquelle: Statistik Austria',
    url: 'https://data.example/set',
    license: 'CC BY 4.0',
    licenseUrl: 'https://license.example/by',
    note: 'The change is our own calculation.',
  },
};

describe('NationalTrendPanel', () => {
  let fixture: ComponentFixture<NationalTrendPanel>;
  let panel: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(NationalTrendPanel);
    panel = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('slug', 'butter');
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  async function answerWith(change: Partial<NationalTrend>): Promise<string> {
    http.expectOne('/api/products/butter/national-trend').flush({ ...TREND, ...change });
    await fixture.whenStable();
    return text();
  }

  function text(): string {
    return panel.textContent.replace(/\s+/g, ' ').trim();
  }

  it('names the food group, and says that the trend is not about the product or a store', async () => {
    const shown = await answerWith({});

    expect(shown).toContain('Food group Butter und andere Fettstoffe aus der Milch');
    expect(shown).toContain('across Austria, not for this product or a store');
    expect(shown).toContain('The value for Nov 2026 is provisional');
  });

  it.each([
    [-11.7, '11.7% lower than a year before, in Nov 2026'],
    [4, '4.0% higher than a year before, in Nov 2026'],
    [0, 'No change from a year before, in Nov 2026'],
  ])('puts a change of %d into words', async (percentVsYearAgo, words) => {
    expect(await answerWith({ percentVsYearAgo })).toContain(words);
  });

  it('leaves the change out when there is no value from a year before', async () => {
    const shown = await answerWith({ percentVsYearAgo: null });

    expect(shown).not.toContain('a year before');
    expect(panel.querySelector('svg')).not.toBeNull();
  });

  it('shows index values and never euros', async () => {
    const shown = await answerWith({});

    expect(shown).toContain('Nov 2025: 147.3 Nov 2026: 130.1');
    expect(shown).toContain('100 is the average of 2020. These are index values, not euros.');
    expect(shown).not.toContain('€');
  });

  it('shows the source with its licence and what we calculated', async () => {
    const shown = await answerWith({});

    expect(shown).toContain(
      'Datenquelle: Statistik Austria, CC BY 4.0. The change is our own calculation.',
    );
    const links = [...panel.querySelectorAll('a')].map((link) => link.getAttribute('href'));
    expect(links).toEqual(['https://data.example/set', 'https://license.example/by']);
  });

  it('shows nothing while loading and for a product without a trend', async () => {
    expect(text()).toBe('');

    const shown = await answerWith({
      group: null,
      latestMonth: null,
      percentVsYearAgo: null,
      months: [],
    });

    expect(shown).toBe('');
    expect(panel.children).toHaveLength(0);
  });

  it('says so when the trend could not be loaded', async () => {
    http
      .expectOne('/api/products/butter/national-trend')
      .flush(null, { status: 502, statusText: 'Failed' });
    await fixture.whenStable();

    expect(text()).toBe('The national price trend could not be loaded.');
  });

  it('treats an answer in another shape like a failed one, and logs the field', async () => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    const { months, ...rest } = TREND;
    http.expectOne('/api/products/butter/national-trend').flush({ ...rest, values: months });
    await fixture.whenStable();

    expect(text()).toBe('The national price trend could not be loaded.');
    expect(String(logged.mock.calls[0]?.[0])).toContain('answer.months is missing');
  });

  it('keeps a strange name in the address inside the product path', async () => {
    await answerWith({});

    fixture.componentRef.setInput('slug', 'a/b?c');
    fixture.detectChanges();

    http.expectOne('/api/products/a%2Fb%3Fc/national-trend').flush(TREND);
  });
});

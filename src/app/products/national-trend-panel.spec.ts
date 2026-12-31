import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NationalTrendPanel } from './national-trend-panel';
import { NationalTrend } from './product';
import { toTrendLine } from './trend-line';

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
    [-11.7, 'In Nov 2026 11.7% lower than a year before'],
    [4, 'In Nov 2026 4.0% higher than a year before'],
    [0, 'In Nov 2026 almost no change from a year before'],
  ])('puts a change of %d into words', async (percentVsYearAgo, words) => {
    expect(await answerWith({ percentVsYearAgo })).toContain(words);
  });

  it('leaves the change out when there is no value from a year before', async () => {
    const shown = await answerWith({ percentVsYearAgo: null });

    expect(shown).not.toContain('a year before');
    expect(panel.querySelector('svg')).not.toBeNull();
  });

  it('draws the line, the area and the average of the base year', async () => {
    await answerWith({ baseYear: 2025 });

    const chart = toTrendLine(TREND.months);
    if (chart === null) throw new Error('the sample needs a chart');
    const svg = panel.querySelector('svg');
    expect(svg?.getAttribute('viewBox')).toBe('0 0 12 1');
    expect(svg?.querySelector('.line')?.getAttribute('d')).toBe(chart.line);
    expect(svg?.querySelector('.area')?.getAttribute('d')).toBe(chart.area);
    const base = panel.querySelector<HTMLElement>('.base');
    expect(parseFloat(base?.style.bottom ?? '')).toBeCloseTo((100 / 147.28) * 92);
    expect(text()).toContain('100 is the average of 2025.');
  });

  it('puts what only the drawing shows into words: the extremes and a gap', async () => {
    const shown = await answerWith({
      months: [
        { month: '2026-08', index: 98 },
        { month: '2026-09', index: 212 },
        { month: '2026-10', index: 86.2 },
        { month: '2026-12', index: 90 },
      ],
    });

    expect(shown).toContain('Highest: 212.0 in Sep 2026. Lowest: 86.2 in Oct 2026. A gap is');
  });

  it('does not explain a gap when there is none', async () => {
    expect(await answerWith({ months: TREND.months.slice(1) })).not.toContain('A gap is');
  });

  it('marks the German name for screen readers', async () => {
    await answerWith({});

    expect(panel.querySelector('span[lang=de]')?.textContent).toBe(TREND.group?.name);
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

  it('says that it is loading, and that a product has no trend', async () => {
    expect(text()).toBe('Loading the national price trend…');

    const shown = await answerWith({
      group: null,
      latestMonth: null,
      percentVsYearAgo: null,
      months: [],
    });

    expect(shown).toBe('There is no national price trend for this product.');
  });

  it('says so when the trend could not be loaded, and loads again on request', async () => {
    http
      .expectOne('/api/products/butter/national-trend')
      .flush(null, { status: 502, statusText: 'Failed' });
    await fixture.whenStable();

    expect(text()).toContain('The national price trend could not be loaded.');
    panel.querySelector('button')?.click();
    fixture.detectChanges();
    expect(text()).toBe('Loading the national price trend…');
    expect(await answerWith({})).toContain('11.7% lower');
  });

  it('treats an answer in another shape like a failed one, and logs the field', async () => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    const { months, ...rest } = TREND;
    http.expectOne('/api/products/butter/national-trend').flush({ ...rest, values: months });
    await fixture.whenStable();

    expect(text()).toContain('The national price trend could not be loaded.');
    expect(String(logged.mock.calls[0]?.[0])).toContain('answer.months is missing');
  });

  it('keeps a strange name in the address inside the product path', async () => {
    await answerWith({});

    fixture.componentRef.setInput('slug', 'a/b?c');
    fixture.detectChanges();

    http.expectOne('/api/products/a%2Fb%3Fc/national-trend').flush(TREND);
  });
});

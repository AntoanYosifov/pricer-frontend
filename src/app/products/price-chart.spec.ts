import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PriceChart } from './price-chart';
import { toChartDays } from './price-chart-days';
import { DailyPrice } from './product';

/** Five days: the third has no price, nobody looked on the fourth. */
const HISTORY: DailyPrice[] = [
  { observedOn: '2026-12-01', price: 2, onPromotion: false },
  { observedOn: '2026-12-02', price: 1, onPromotion: true },
  { observedOn: '2026-12-03', price: null, onPromotion: null },
  { observedOn: '2026-12-05', price: 1.5, onPromotion: false },
];
const LOWEST = '€1.00 on 2 Dec 2026, lowest shown, on promotion';
const LAST = '€1.50 on 5 Dec 2026';

describe('PriceChart', () => {
  let fixture: ComponentFixture<PriceChart>;
  let element: HTMLElement;

  function draw(history: DailyPrice[], usualPrice: number | null = 2): void {
    fixture = TestBed.createComponent(PriceChart);
    element = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('chart', toChartDays(history, usualPrice));
    fixture.componentRef.setInput('usualPrice', usualPrice);
    fixture.componentRef.setInput('retailerName', 'SPAR');
    fixture.detectChanges();
  }

  function find(selector: string): HTMLElement {
    const found = element.querySelector<HTMLElement>(selector);
    if (found === null) throw new Error(`The chart has no ${selector}`);
    return found;
  }

  function slider(): HTMLInputElement {
    return find('input') as HTMLInputElement;
  }

  function marked(): string | null {
    return slider().getAttribute('aria-valuetext');
  }

  function pressKeyTo(position: number): void {
    slider().value = String(position);
    slider().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  /** The plot is 500 wide here and starts at 100, so each of the five days is 100 wide. */
  function point(type: string, clientX: number, buttons = 0): void {
    const plot = find('.plot');
    plot.getBoundingClientRect = () => new DOMRect(100, 0, 500, 200);
    plot.setPointerCapture = () => undefined;
    plot.dispatchEvent(new PointerEvent(type, { clientX, buttons }));
    fixture.detectChanges();
  }

  it('starts on the lowest price, in the drawing and in the label', () => {
    draw(HISTORY);

    expect(marked()).toBe(LOWEST);
    expect(find('.label').textContent.replace(/\s+/g, ' ').trim()).toBe(
      '€1.002 Dec 2026lowest shown, on promotion',
    );
    expect(find('.marker').style.left).toBe('30%');
    expect(find('.label').style.left).toBe('30%');
    expect(find('.point').style.bottom).toBe('46%');
  });

  it('starts on the latest price when the lowest is the usual one', () => {
    draw(HISTORY, 1);

    expect(marked()).toBe(LAST);
  });

  it('draws every price at its height', () => {
    draw(HISTORY);

    const tops = [...element.querySelectorAll('.bar')].map((bar) => Number(bar.getAttribute('y2')));
    expect(tops).toHaveLength(3);
    [0.08, 0.54, 0.31].forEach((top, bar) => {
      expect(tops[bar]).toBeCloseTo(top);
    });
    expect(find('.line').getAttribute('d')).toMatch(/^M0 .*H1V.*H2M4 .*H5$/);
    expect(find('.usual').style.bottom).toBe('92%');
  });

  it('shows the first and the last date', () => {
    draw(HISTORY);

    expect([...find('.ends').children].map((end) => end.textContent)).toEqual([
      '1 Dec 2026',
      '5 Dec 2026',
    ]);
  });

  it('explains only what the drawing contains', () => {
    draw(HISTORY);
    expect(element.querySelectorAll('.bar.promotion')).toHaveLength(1);
    const key = find('.key').textContent;
    expect(key).toContain('On promotion');
    expect(key).toContain('A gap is a day without a price');
    expect(key).toContain('€2.00');

    draw(
      HISTORY.slice(0, 2).map((day) => ({ ...day, onPromotion: false })),
      null,
    );
    const plainKey = find('.key').textContent;
    expect(plainKey).not.toContain('On promotion');
    expect(plainKey).not.toContain('gap');
    expect(plainKey).not.toContain('Usual');
  });

  it('gives the slider a name and one step for each recorded day', () => {
    draw(HISTORY);

    expect(slider().getAttribute('aria-label')).toBe('Day in the price history at SPAR');
    expect(slider().max).toBe('3');
    expect(slider().value).toBe('1');
  });

  it('reaches the next recorded day with one key press, also across a gap', () => {
    draw(HISTORY);

    pressKeyTo(2);
    expect(marked()).toBe('Unavailable on 3 Dec 2026');
    expect(element.querySelector('.point')).toBeNull();

    pressKeyTo(3);
    expect(marked()).toBe(LAST);
  });

  it('follows the mouse and returns to the picked day when it leaves', () => {
    draw(HISTORY);
    pressKeyTo(3);

    point('pointermove', 110);
    expect(marked()).toBe('€2.00 on 1 Dec 2026');

    point('pointerleave', 90);
    expect(marked()).toBe(LAST);
  });

  it('keeps the day of a click or tap, the same one the mouse showed', () => {
    draw(HISTORY);
    point('pointermove', 199);
    const hovered = marked();

    point('pointerdown', 199, 1);
    point('pointerleave', 90);

    expect(hovered).toBe('€2.00 on 1 Dec 2026');
    expect(marked()).toBe(hovered);
  });

  it('keeps the last day when a finger drags past the edge', () => {
    draw(HISTORY);

    point('pointerdown', 110, 1);
    point('pointermove', 900, 1);
    point('pointerleave', 900);

    expect(marked()).toBe(LAST);
  });
});

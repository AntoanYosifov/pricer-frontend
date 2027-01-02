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
  const captured = vi.fn();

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

  /** With the class that hides a date where there is no room for it. */
  function shownDates(): string[] {
    return [...element.querySelectorAll('.date')].map((date) => {
      const role = date.className.replace('date', '').trim();
      return date.textContent + (role ? ` (${role})` : '');
    });
  }

  function pressKeyTo(position: number): void {
    slider().value = String(position);
    slider().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  /** The plot is 500 wide here and starts at 100, so each of the five days is 100 wide. */
  function point(type: string, clientX: number, options: PointerEventInit = {}): void {
    const plot = find('.plot');
    plot.getBoundingClientRect = () => new DOMRect(100, 0, 500, 200);
    plot.setPointerCapture = captured;
    plot.dispatchEvent(
      new PointerEvent(type, { clientX, pointerId: 7, isPrimary: true, ...options }),
    );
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

  it('marks the first and the last date of a short history', () => {
    draw(HISTORY);

    expect(shownDates()).toEqual(['1 Dec 2026', '5 Dec 2026']);
  });

  it('marks dates between them in a longer one, in the middle of their day', () => {
    draw([HISTORY[0], { ...HISTORY[3], observedOn: '2026-12-10' }] as DailyPrice[]);

    expect(shownDates()).toEqual([
      '1 Dec 2026',
      '3 Dec (spare)',
      '6 Dec (middle)',
      '8 Dec (spare)',
      '10 Dec 2026',
    ]);
    const placesOf = (selector: string) =>
      [...element.querySelectorAll<HTMLElement>(selector)].map((mark) =>
        Math.round(parseFloat(mark.style.getPropertyValue('--place'))),
      );
    expect(placesOf('.tick')).toEqual([5, 25, 55, 75, 95]);
    expect(placesOf('.date')).toEqual(placesOf('.tick'));
  });

  it('explains only what the drawing contains', () => {
    draw(HISTORY);
    expect(element.querySelectorAll('.bar.promotion')).toHaveLength(1);
    const key = find('.key').textContent;
    expect(key).toContain('Price');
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

    point('pointerdown', 199);
    point('pointerup', 199);
    point('pointerleave', 90);

    expect(hovered).toBe('€2.00 on 1 Dec 2026');
    expect(marked()).toBe(hovered);
  });

  it('keeps the last day when a finger drags past the edge', () => {
    draw(HISTORY);

    point('pointerdown', 110);
    expect(captured).toHaveBeenCalledWith(7);
    point('pointermove', 900);
    point('pointerup', 900);
    point('pointerleave', 900);

    expect(marked()).toBe(LAST);
  });

  it('goes back to the day before when the finger only scrolls the page', () => {
    draw(HISTORY);

    point('pointerdown', 110);
    point('pointermove', 120);
    point('pointercancel', 120);

    expect(marked()).toBe(LOWEST);
  });

  it('goes back to an earlier pick, and then only follows the mouse', () => {
    draw(HISTORY);
    pressKeyTo(3);
    point('pointerdown', 110);
    point('pointercancel', 110);
    expect(marked()).toBe(LAST);

    point('pointermove', 110);
    point('pointerleave', 90);
    expect(marked()).toBe(LAST);
  });

  it.each(['pointerup', 'pointercancel', 'lostpointercapture'])(
    'ignores a second finger, also when it ends with %s',
    (end) => {
      const second = { pointerId: 8, isPrimary: false };
      draw(HISTORY);

      point('pointerdown', 110);
      point('pointerdown', 590, second);
      point('pointermove', 590, second);
      point(end, 590, second);
      expect(marked()).toBe('€2.00 on 1 Dec 2026');

      point('pointermove', 590);
      point('pointerup', 590);
      point('pointerleave', 90);
      expect(marked()).toBe(LAST);
    },
  );

  it('follows a mouse that drags with its button held', () => {
    const mouse = { pointerType: 'mouse', buttons: 1 };
    draw(HISTORY);

    point('pointermove', 110, { ...mouse, buttons: 0 });
    point('pointerdown', 110, mouse);
    point('pointermove', 590, mouse);
    expect(marked()).toBe(LAST);

    point('pointerup', 590, { ...mouse, buttons: 0 });
    point('pointerleave', 90, { ...mouse, buttons: 0 });
    expect(marked()).toBe(LAST);
  });

  it.each([
    ['the capture ends', 'lostpointercapture', {}],
    ['the mouse moves without a button', 'pointermove', { pointerType: 'mouse', buttons: 0 }],
  ])('ends a press whose release got lost when %s', (_, type, options) => {
    draw(HISTORY);
    point('pointerdown', 590);
    point(type, 590, options);

    point('pointermove', 110);
    point('pointerleave', 90);

    expect(marked()).toBe(LAST);
  });

  it('only follows the mouse again after a press has ended', () => {
    draw(HISTORY);
    point('pointerdown', 590);
    point('pointerup', 590);

    point('pointermove', 110);
    point('pointerleave', 90);

    expect(marked()).toBe(LAST);
  });

  it.each([{ button: 2 }, { ctrlKey: true }])('picks no day when a menu opens (%j)', (options) => {
    draw(HISTORY);

    point('pointerdown', 110, options);
    point('pointerleave', 90);

    expect(marked()).toBe(LOWEST);
  });

  it('lets the arrow keys go on after a click, also while the mouse stays there', () => {
    draw(HISTORY);
    point('pointermove', 110);
    point('pointerdown', 110);
    const mousedown = new MouseEvent('mousedown', { cancelable: true });
    find('.plot').dispatchEvent(mousedown);
    expect(document.activeElement).toBe(slider());
    expect(mousedown.defaultPrevented).toBe(true);

    pressKeyTo(3);

    expect(marked()).toBe(LAST);
  });

  it('shows the focus frame for keys, not for clicks', () => {
    draw(HISTORY);
    find('.plot').dispatchEvent(new MouseEvent('mousedown'));
    fixture.detectChanges();
    expect(find('.plot').classList).toContain('focused-by-click');

    slider().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    fixture.detectChanges();
    expect(find('.plot').classList).not.toContain('focused-by-click');

    find('.plot').dispatchEvent(new MouseEvent('mousedown'));
    slider().blur();
    fixture.detectChanges();
    expect(find('.plot').classList).not.toContain('focused-by-click');
  });

  it('shows no focus frame after a click when the window was left and opened again', () => {
    draw(HISTORY);
    find('.plot').dispatchEvent(new MouseEvent('mousedown'));

    slider().dispatchEvent(new FocusEvent('blur'));
    fixture.detectChanges();

    expect(find('.plot').classList).toContain('focused-by-click');
  });

  it('leaves the focus alone on a right click', () => {
    draw(HISTORY);

    find('.plot').dispatchEvent(new MouseEvent('mousedown', { button: 2 }));

    expect(document.activeElement).not.toBe(slider());
  });

  it('draws each bar in the middle of its day and slides the label along with the marker', () => {
    draw(HISTORY);

    expect(find('svg').getAttribute('viewBox')).toBe('0 0 5 1');
    const bars = [...element.querySelectorAll('.bar')];
    expect(bars.map((bar) => bar.getAttribute('x1'))).toEqual(['0.5', '1.5', '4.5']);
    expect(find('.label').style.translate).toBe('-30%');
  });

  it('marks no promotion when the store did not say', () => {
    draw(HISTORY.map((day) => ({ ...day, onPromotion: null })));

    expect(element.querySelector('.bar.promotion')).toBeNull();
    expect(find('.key').textContent).not.toContain('On promotion');
  });

  it.each([
    ['nobody looked', [0, 1, 3]],
    ['the product was unavailable', [0, 1, 2]],
  ])('explains the gap when %s', (_, days) => {
    draw(HISTORY.filter((_day, index) => days.includes(index)));

    expect(find('.key').textContent).toContain('A gap is a day without a price');
  });

  it('calls every one of the equally low days the lowest', () => {
    draw(HISTORY.map((day) => ({ ...day, price: day.price === 1.5 ? 1 : day.price })));
    expect(marked()).toBe('€1.00 on 5 Dec 2026, lowest shown');

    pressKeyTo(1);
    expect(marked()).toBe(LOWEST);
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PriceChart } from './price-chart';
import { toChartDays } from './price-chart-days';
import { DailyPrice } from './product';

const HISTORY: DailyPrice[] = [
  { observedOn: '2026-12-01', price: 1.9, onPromotion: false },
  { observedOn: '2026-12-02', price: 1.5, onPromotion: true },
  { observedOn: '2026-12-03', price: null, onPromotion: null },
  { observedOn: '2026-12-04', price: 1.8, onPromotion: false },
];

describe('PriceChart', () => {
  function draw(history: DailyPrice[]): ComponentFixture<PriceChart> {
    const fixture = TestBed.createComponent(PriceChart);
    fixture.componentRef.setInput('chart', toChartDays(history, 1.9));
    fixture.componentRef.setInput('usualPrice', 1.9);
    fixture.componentRef.setInput('retailerName', 'SPAR');
    fixture.detectChanges();
    return fixture;
  }

  function sliderOf(fixture: ComponentFixture<PriceChart>): HTMLInputElement {
    const slider = (fixture.nativeElement as HTMLElement).querySelector('input');
    if (slider === null) throw new Error('The chart has no slider');
    return slider;
  }

  function spoken(fixture: ComponentFixture<PriceChart>): string | null {
    return sliderOf(fixture).getAttribute('aria-valuetext');
  }

  it('marks the lowest price first', () => {
    expect(spoken(draw(HISTORY))).toBe('€1.50 on 2 Dec 2026, lowest shown, on promotion');
  });

  it('calls no price the lowest when it never changed', () => {
    const same = HISTORY.map((day) => ({ ...day, price: 2, onPromotion: false }));

    expect(spoken(draw(same))).toBe('€2.00 on 4 Dec 2026');
  });

  it.each([
    [2, 'Unavailable on 3 Dec 2026'],
    [3, '€1.80 on 4 Dec 2026'],
  ])('moves the marker to day %i', (day, text) => {
    const fixture = draw(HISTORY);
    const slider = sliderOf(fixture);

    slider.value = String(day);
    slider.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(spoken(fixture)).toBe(text);
  });

  it('draws a bar for each day with a price and explains amber only when it is there', () => {
    const element = draw(HISTORY).nativeElement as HTMLElement;
    expect(element.querySelectorAll('.bar')).toHaveLength(3);
    expect(element.querySelectorAll('.bar.promotion')).toHaveLength(1);
    expect(element.textContent).toContain('Amber bars');

    const plain = draw(HISTORY.map((day) => ({ ...day, onPromotion: false })));
    expect((plain.nativeElement as HTMLElement).textContent).not.toContain('Amber bars');
  });
});

import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { ChartDays, nearestDay, toLinePath } from './price-chart-days';

/** One store's prices by date. The reader moves the marker by mouse, touch or arrow keys. */
@Component({
  imports: [CurrencyPipe, DatePipe],
  selector: 'app-price-chart',
  styleUrl: './price-chart.css',
  templateUrl: './price-chart.html',
})
export class PriceChart {
  readonly chart = input.required<ChartDays>();
  readonly usualPrice = input.required<number | null>();
  readonly retailerName = input.required<string>();

  private readonly pickedDay = signal<number | undefined>(undefined);
  protected readonly marked = computed(() => {
    const { days, lowest } = this.chart();
    const picked = this.pickedDay();
    return (picked === undefined ? undefined : nearestDay(days, picked)) ?? lowest;
  });
  protected readonly isLowest = computed(
    () => this.chart().changed && this.marked().price === this.chart().lowest.price,
  );
  protected readonly line = computed(() => toLinePath(this.chart().days));
  protected readonly hasPromotion = computed(() =>
    this.chart().days.some(({ onPromotion }) => onPromotion === true),
  );

  protected pick(slider: EventTarget | null): void {
    if (slider instanceof HTMLInputElement) this.pickedDay.set(slider.valueAsNumber);
  }

  protected follow(event: PointerEvent): void {
    if (event.pointerType !== 'mouse' || !(event.target instanceof HTMLElement)) return;
    const share = event.offsetX / event.target.clientWidth;
    this.pickedDay.set(Math.floor(share * this.chart().length));
  }

  protected leave(event: PointerEvent): void {
    if (event.pointerType === 'mouse') this.pickedDay.set(undefined);
  }
}

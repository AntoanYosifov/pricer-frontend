import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { ChartDay, ChartDays, nearestDay, toLinePath } from './price-chart-days';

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

  /** Stays until the reader picks another day. */
  private readonly picked = signal<ChartDay | undefined>(undefined);
  /** Only while the mouse is over the chart. */
  private readonly hovered = signal<ChartDay | undefined>(undefined);
  protected readonly marked = computed(
    () => this.hovered() ?? this.picked() ?? this.chart().lowest ?? this.chart().latest,
  );
  protected readonly isLowest = computed(() => {
    const { lowest } = this.chart();
    return lowest !== null && this.marked().price === lowest.price;
  });
  protected readonly line = computed(() => toLinePath(this.chart().days));
  protected readonly hasPromotion = computed(() =>
    this.chart().days.some(({ onPromotion }) => onPromotion === true),
  );
  protected readonly hasGap = computed(
    () => this.chart().days.filter(({ price }) => price !== null).length < this.chart().length,
  );

  /** The slider counts recorded days, so one key press always reaches the next one. */
  protected pickByKey(slider: EventTarget | null): void {
    if (!(slider instanceof HTMLInputElement)) return;
    this.hovered.set(undefined);
    this.picked.set(this.chart().days[slider.valueAsNumber]);
  }

  protected press(event: PointerEvent): void {
    // Without the capture a drag would end at the edge of the chart.
    if (event.currentTarget instanceof HTMLElement) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    this.picked.set(this.dayUnder(event));
  }

  protected move(event: PointerEvent): void {
    if (event.buttons > 0) {
      this.hovered.set(undefined);
      this.picked.set(this.dayUnder(event));
    } else {
      this.hovered.set(this.dayUnder(event));
    }
  }

  protected leave(): void {
    this.hovered.set(undefined);
  }

  private dayUnder(event: PointerEvent): ChartDay | undefined {
    if (!(event.currentTarget instanceof HTMLElement)) return undefined;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const { days, length } = this.chart();
    return nearestDay(days, Math.floor(((event.clientX - left) / width) * length));
  }
}

import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { ChartDay, ChartDays, nearestDay, toDateMarks, toLinePath } from './price-chart-days';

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
  /** What was picked before the current press. */
  private press: { before: ChartDay | undefined } | undefined;
  /** The browser shows the focus frame after a click too, because the focus is set by code. Only key users need it. */
  protected readonly focusedByClick = signal(false);
  protected readonly marked = computed(
    () => this.hovered() ?? this.picked() ?? this.chart().lowest ?? this.chart().latest,
  );
  protected readonly isLowest = computed(() => {
    const { lowest } = this.chart();
    return lowest !== null && this.marked().price === lowest.price;
  });
  protected readonly line = computed(() => toLinePath(this.chart().days));
  protected readonly dateMarks = computed(() => toDateMarks(this.chart()));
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

  protected startPress(event: PointerEvent): void {
    // Ctrl and click opens the menu on a Mac. A second finger is not primary, and no handler here follows it.
    if (event.button !== 0 || event.ctrlKey || !event.isPrimary) return;
    // Without the capture a drag would end at the edge of the chart.
    if (event.currentTarget instanceof HTMLElement) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    this.press = { before: this.picked() };
    this.hovered.set(undefined);
    this.picked.set(this.dayUnder(event));
  }

  protected endPress(event: PointerEvent): void {
    if (!event.isPrimary) return;
    this.press = undefined;
  }

  /** The finger turned out to scroll the page, so it didn't mean to pick a day. */
  protected cancelPress(event: PointerEvent): void {
    if (!event.isPrimary) return;
    if (this.press !== undefined) this.picked.set(this.press.before);
    this.press = undefined;
  }

  /** Arrow keys go on from the clicked day. The browser itself would move the focus away from the slider. */
  protected focusSlider(event: MouseEvent, slider: HTMLInputElement): void {
    if (event.button !== 0) return;
    event.preventDefault();
    this.focusedByClick.set(true);
    slider.focus({ preventScroll: true });
  }

  /** Switching to another window also sends a blur, but the slider stays the active element and gets its focus back. */
  protected loseFocus(event: FocusEvent): void {
    if (document.activeElement !== event.target) this.focusedByClick.set(false);
  }

  protected move(event: PointerEvent): void {
    if (!event.isPrimary) return;
    // The end of a press can get lost, for example in a menu.
    if (event.pointerType === 'mouse' && event.buttons === 0) this.endPress(event);
    const target = this.press === undefined ? this.hovered : this.picked;
    target.set(this.dayUnder(event));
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

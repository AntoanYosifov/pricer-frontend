import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { injectNationalTrend } from './product-api';
import { toTrendLine } from './trend-line';

/** Context beside the stores' prices. It loads on its own, so the prices stay when it fails. */
@Component({
  imports: [DatePipe, DecimalPipe],
  selector: 'app-national-trend',
  styleUrl: './national-trend-panel.css',
  templateUrl: './national-trend-panel.html',
})
export class NationalTrendPanel {
  readonly slug = input.required<string>();

  protected readonly trend = injectNationalTrend(this.slug);
  protected readonly chart = computed(() =>
    this.trend.hasValue() ? toTrendLine(this.trend.value().months) : null,
  );
  protected readonly abs = Math.abs;
}

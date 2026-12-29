import { DailyPrice } from './product';

export interface PricePeriod {
  from: string;
  to: string;
  price: number | null;
  onPromotion: boolean | null;
}

const ONE_DAY = 24 * 60 * 60 * 1000;

/**
 * Joins the days on which nothing changed, newest period first. A day without an observation ends the period: we don't
 * know what the price was then.
 */
export function toPricePeriods(oldestFirst: DailyPrice[]): PricePeriod[] {
  const periods: PricePeriod[] = [];
  for (const { observedOn, price, onPromotion } of oldestFirst) {
    const last = periods.at(-1);
    if (
      last?.price === price &&
      last.onPromotion === onPromotion &&
      isNextDay(last.to, observedOn)
    ) {
      last.to = observedOn;
    } else {
      periods.push({ from: observedOn, to: observedOn, price, onPromotion });
    }
  }
  return periods.reverse();
}

/** A date without a time is read as UTC, so every day has 24 hours here. */
function isNextDay(day: string, other: string): boolean {
  return Date.parse(other) - Date.parse(day) === ONE_DAY;
}

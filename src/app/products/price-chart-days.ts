import { DailyPrice } from './product';

export interface ChartDay extends DailyPrice {
  /** Counts the days since the first one, so days nobody looked keep their room in the chart. */
  day: number;
  /** Share of the chart's height, from 0 to 1. The chart starts at zero euros: small changes look small. */
  height: number;
}

export interface ChartDays {
  days: ChartDay[];
  /** All days from the first to the last, also the ones nobody looked. */
  length: number;
  usualHeight: number | null;
  /** The latest day with a price. */
  latest: ChartDay;
  /**
   * The latest day with the lowest price. Null unless it is below the usual price: a store that raises a price and
   * then "reduces" it again must not get its old price praised.
   */
  lowest: ChartDay | null;
}

export interface DateMark {
  /** Counts from the first day of the chart, like ChartDay.day. */
  day: number;
  date: string;
}

const ONE_DAY = 24 * 60 * 60 * 1000;
/** A little room above the highest price, so its line isn't cut off. */
const HIGHEST_PRICE_AT = 0.92;

/** Null when there are fewer than two prices: one price is no history to draw. */
export function toChartDays(
  oldestFirst: DailyPrice[],
  usualPrice: number | null,
): ChartDays | null {
  const first = oldestFirst[0];
  const last = oldestFirst.at(-1);
  const prices = oldestFirst.flatMap(({ price }) => (price === null ? [] : [price]));
  if (first === undefined || last === undefined || prices.length < 2) return null;

  const highest = Math.max(...prices, usualPrice ?? 0);
  const toHeight = (price: number) => (highest === 0 ? 0 : (price / highest) * HIGHEST_PRICE_AT);
  const lowestPrice = Math.min(...prices);
  const days = oldestFirst.map((entry) => ({
    ...entry,
    day: daysBetween(first.observedOn, entry.observedOn),
    height: toHeight(entry.price ?? 0),
  }));
  const lowest = days.filter(({ price }) => price === lowestPrice).at(-1);
  const latest = days.filter(({ price }) => price !== null).at(-1);
  if (lowest === undefined || latest === undefined) return null;

  return {
    days,
    length: daysBetween(first.observedOn, last.observedOn) + 1,
    usualHeight: usualPrice === null ? null : toHeight(usualPrice),
    latest,
    lowest: usualPrice !== null && lowestPrice < usualPrice ? lowest : null,
  };
}

/** An SVG path, one unit wide per day. It stops where a day has no price: we don't know what it was then. */
export function toLinePath(days: ChartDay[]): string {
  let path = '';
  let previousDay: number | undefined;
  for (const { day, price, height } of days) {
    if (price === null) continue;
    const y = 1 - height;
    path +=
      previousDay === day - 1
        ? `V${String(y)}H${String(day + 1)}`
        : `M${String(day)} ${String(y)}H${String(day + 1)}`;
    previousDay = day;
  }
  return path;
}

/**
 * The dates to read the chart by: the first and the last day, and in a longer history three between them. In a short
 * one they would stand too close to each other.
 */
export function toDateMarks({ days, length }: ChartDays): DateMark[] {
  const first = days[0];
  if (first === undefined) return [];
  const steps = length < 9 ? 1 : 4;
  return Array.from({ length: steps + 1 }, (_, index) => {
    const day = Math.round((index * (length - 1)) / steps);
    return { day, date: addDays(first.observedOn, day) };
  });
}

export function nearestDay(days: ChartDay[], day: number): ChartDay | undefined {
  return days.reduce<ChartDay | undefined>(
    (nearest, candidate) =>
      nearest === undefined || Math.abs(candidate.day - day) < Math.abs(nearest.day - day)
        ? candidate
        : nearest,
    undefined,
  );
}

function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * ONE_DAY).toISOString().slice(0, 10);
}

/** A date without a time is read as UTC, so every day has 24 hours here. */
function daysBetween(day: string, other: string): number {
  return (Date.parse(other) - Date.parse(day)) / ONE_DAY;
}

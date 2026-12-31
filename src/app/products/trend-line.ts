import { TrendMonth } from './product';

export interface TrendLine {
  /** SVG paths, one unit wide per month and one unit high. */
  line: string;
  area: string;
  /** The number of steps from the first month to the last. */
  length: number;
  /** Share of the chart's height at which the average of the base year lies. */
  baseHeight: number;
  first: TrendMonth;
  last: TrendMonth;
}

/** The average of the base year, by definition of the index. */
const BASE_INDEX = 100;
/** A little room above the highest value, so its line isn't cut off. */
const HIGHEST_INDEX_AT = 0.92;

/** Null when there are fewer than two months. The chart starts at zero, like the price chart: small changes look small. */
export function toTrendLine(oldestFirst: TrendMonth[]): TrendLine | null {
  const first = oldestFirst[0];
  const last = oldestFirst.at(-1);
  if (first === undefined || last === undefined || oldestFirst.length < 2) return null;

  const highest = Math.max(BASE_INDEX, ...oldestFirst.map(({ index }) => index));
  const toHeight = (index: number) => (index / highest) * HIGHEST_INDEX_AT;
  const points = oldestFirst.map(({ month, index }) => ({
    x: monthsBetween(first.month, month),
    y: 1 - toHeight(index),
  }));

  return {
    ...toPaths(points),
    length: monthsBetween(first.month, last.month),
    baseHeight: toHeight(BASE_INDEX),
    first,
    last,
  };
}

/** Both stop where a month is missing: we don't know what it was then. */
function toPaths(points: { x: number; y: number }[]): { line: string; area: string } {
  let line = '';
  let area = '';
  points.forEach(({ x, y }, position) => {
    const point = `${String(x)} ${String(y)}`;
    const startsHere = points[position - 1]?.x !== x - 1;
    const endsHere = points[position + 1]?.x !== x + 1;
    // The line to itself makes a month between two gaps visible as a dot.
    line += startsHere ? `M${point}L${point}` : `L${point}`;
    area += startsHere ? `M${String(x)} 1L${point}` : `L${point}`;
    if (endsHere) area += 'V1Z';
  });
  return { line, area };
}

function monthsBetween(month: string, other: string): number {
  return countMonths(other) - countMonths(month);
}

function countMonths(month: string): number {
  return Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7));
}

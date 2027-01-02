import { nearestDay, toChartDays, toDateMarks, toLinePath } from './price-chart-days';
import { DailyPrice } from './product';

function day(observedOn: string, price: number | null) {
  return { observedOn, price, onPromotion: false } satisfies DailyPrice;
}

describe('toChartDays', () => {
  it.each([
    ['no days', []],
    ['one day', [day('2026-12-01', 2)]],
    ['one price among unavailable days', [day('2026-12-01', null), day('2026-12-02', 2)]],
  ])('draws nothing for %s', (_, history) => {
    expect(toChartDays(history, 2)).toBeNull();
  });

  it('places days by date, so days nobody looked keep their room', () => {
    const chart = toChartDays([day('2026-12-01', 2), day('2026-12-04', 2)], null);

    expect(chart?.days.map((entry) => entry.day)).toEqual([0, 3]);
    expect(chart?.length).toBe(4);
  });

  it('counts whole days across the change to summer time', () => {
    const chart = toChartDays([day('2027-03-27', 2), day('2027-03-29', 2)], null);

    expect(chart?.length).toBe(3);
  });

  it('starts at zero euros, so half the price is half as high', () => {
    const chart = toChartDays([day('2026-12-01', 4), day('2026-12-02', 2)], null);

    const [full = 0, half = 0] = chart?.days.map(({ height }) => height) ?? [];
    expect(half).toBeCloseTo(full / 2);
  });

  it('keeps a usual price above every shown price inside the chart', () => {
    const chart = toChartDays([day('2026-12-01', 1), day('2026-12-02', 1)], 10);

    expect(chart?.usualHeight).toBeLessThan(1);
    expect(chart?.usualHeight).toBeGreaterThan(chart?.days[0]?.height ?? 1);
  });

  it('finds the latest of the lowest days and never an unavailable one', () => {
    const chart = toChartDays(
      [day('2026-12-01', 1), day('2026-12-02', 1), day('2026-12-03', null), day('2026-12-04', 2)],
      2,
    );

    expect(chart?.lowest?.observedOn).toBe('2026-12-02');
  });

  it.each([
    ['is the usual one again after a rise', 1],
    ['has no usual price to compare with', null],
  ])('praises no price as the lowest when it %s', (_, usualPrice) => {
    const history = [day('2026-12-01', 1), day('2026-12-02', 1.3), day('2026-12-03', 1)];

    expect(toChartDays(history, usualPrice)?.lowest).toBeNull();
  });

  it('knows the latest day with a price', () => {
    const history = [day('2026-12-01', 1), day('2026-12-02', 2), day('2026-12-03', null)];

    expect(toChartDays(history, null)?.latest.observedOn).toBe('2026-12-02');
  });

  it('survives prices of zero', () => {
    const chart = toChartDays([day('2026-12-01', 0), day('2026-12-02', 0)], null);

    expect(chart?.days.map(({ height }) => height)).toEqual([0, 0]);
  });
});

describe('toLinePath', () => {
  function pathOf(history: DailyPrice[]): string {
    return toLinePath(toChartDays(history, null)?.days ?? []);
  }

  it('is one line while every day has a price', () => {
    expect(pathOf([day('2026-12-01', 2), day('2026-12-02', 1)]).match(/M/g)).toHaveLength(1);
  });

  it('runs at the height of each price, with a step where it changes', () => {
    const days = toChartDays([day('2026-12-01', 2), day('2026-12-02', 1)], null)?.days ?? [];
    const [high, low] = days.map(({ height }) => String(1 - height));

    expect(toLinePath(days)).toBe(`M0 ${String(high)}H1V${String(low)}H2`);
  });

  it.each([
    ['nobody looked', [day('2026-12-01', 2), day('2026-12-03', 2)]],
    [
      'the product was unavailable',
      [day('2026-12-01', 2), day('2026-12-02', null), day('2026-12-03', 2)],
    ],
  ])('stops where %s', (_, history) => {
    expect(pathOf(history).match(/M\d+/g)).toEqual(['M0', 'M2']);
  });
});

describe('nearestDay', () => {
  it('finds the closest day somebody looked', () => {
    const days = toChartDays([day('2026-12-01', 2), day('2026-12-08', 1)], null)?.days ?? [];

    expect(nearestDay(days, 2)?.day).toBe(0);
    expect(nearestDay(days, 5)?.day).toBe(7);
  });
});

describe('toDateMarks', () => {
  function marksFor(first: string, last: string): string[] {
    const chart = toChartDays(
      [
        { observedOn: first, price: 1, onPromotion: null },
        { observedOn: last, price: 2, onPromotion: null },
      ],
      null,
    );
    return chart === null
      ? []
      : toDateMarks(chart).map(({ day, date }) => `${String(day)} ${date}`);
  }

  it('spreads five dates evenly, also over the turn of the year and the end of summer time', () => {
    expect(marksFor('2026-10-05', '2027-01-02')).toEqual([
      '0 2026-10-05',
      '22 2026-10-27',
      '45 2026-11-19',
      '67 2026-12-11',
      '89 2027-01-02',
    ]);
  });

  it('marks no day twice in a short history', () => {
    expect(marksFor('2026-12-01', '2026-12-02')).toEqual(['0 2026-12-01', '1 2026-12-02']);
  });
});

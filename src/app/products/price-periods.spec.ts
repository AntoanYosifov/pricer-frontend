import { toPricePeriods } from './price-periods';
import { DailyPrice } from './product';

function day(observedOn: string, price: number | null, onPromotion: boolean | null = false) {
  return { observedOn, price, onPromotion } satisfies DailyPrice;
}

describe('toPricePeriods', () => {
  it('has no periods without a history', () => {
    expect(toPricePeriods([])).toEqual([]);
  });

  it('joins days with the same price, newest period first', () => {
    const history = [
      day('2026-12-01', 2),
      day('2026-12-02', 2),
      day('2026-12-03', 1.5),
      day('2026-12-04', 2),
    ];

    expect(toPricePeriods(history)).toEqual([
      { from: '2026-12-04', to: '2026-12-04', price: 2, onPromotion: false },
      { from: '2026-12-03', to: '2026-12-03', price: 1.5, onPromotion: false },
      { from: '2026-12-01', to: '2026-12-02', price: 2, onPromotion: false },
    ]);
  });

  it('never claims a price for a day nobody looked', () => {
    const periods = toPricePeriods([day('2026-12-01', 2), day('2026-12-03', 2)]);

    expect(periods.map(({ from, to }) => [from, to])).toEqual([
      ['2026-12-03', '2026-12-03'],
      ['2026-12-01', '2026-12-01'],
    ]);
  });

  it('starts a new period when only the promotion changes, also to unknown', () => {
    const history = [
      day('2026-12-01', 2, false),
      day('2026-12-02', 2, true),
      day('2026-12-03', 2, null),
    ];

    expect(toPricePeriods(history).map((period) => period.onPromotion)).toEqual([
      null,
      true,
      false,
    ]);
  });

  it('keeps unavailable days apart from a price of zero', () => {
    const history = [day('2026-12-01', null), day('2026-12-02', null), day('2026-12-03', 0)];

    expect(toPricePeriods(history)).toEqual([
      { from: '2026-12-03', to: '2026-12-03', price: 0, onPromotion: false },
      { from: '2026-12-01', to: '2026-12-02', price: null, onPromotion: false },
    ]);
  });

  it.each([
    ['the end of the year', '2026-12-31', '2027-01-01'],
    ['the end of February', '2027-02-28', '2027-03-01'],
    ['the change to summer time', '2027-03-28', '2027-03-29'],
    ['the change to winter time', '2026-10-25', '2026-10-26'],
  ])('joins the days across %s', (_, from, to) => {
    expect(toPricePeriods([day(from, 2), day(to, 2)])).toEqual([
      { from, to, price: 2, onPromotion: false },
    ]);
  });

  it('leaves the history it was given unchanged', () => {
    const history = [day('2026-12-01', 2), day('2026-12-02', 2)];
    const copy = structuredClone(history);

    toPricePeriods(history);

    expect(history).toEqual(copy);
  });
});

import { fromHistoryState, toHistoryState } from './list-address';

describe('the address of a list in the history', () => {
  it.each([
    [{}],
    [{ page: 2 }],
    [{ search: 'milch', page: 3 }],
    [{ group: 'dairy-eggs' }],
    [{ group: 'good-prices' }],
  ])('survives the way to a product and back: %j', (list) => {
    expect(fromHistoryState(toHistoryState(list))).toEqual(list);
  });

  it.each([
    [null],
    [undefined],
    ['text'],
    [{ navigationId: 1 }],
    [{ list: null }],
    [{ list: { page: '2', search: ['a'], group: 'no-such-group' } }],
    [{ list: { page: 1, search: '', group: undefined } }],
  ])('means all products for %j', (state) => {
    expect(fromHistoryState(state)).toEqual({});
  });
});

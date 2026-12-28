import { toPageNumber } from './page-number';

describe('toPageNumber', () => {
  it.each([
    ['1', 1],
    ['3', 3],
    ['20', 20],
  ])('reads "%s"', (text, pageNumber) => {
    expect(toPageNumber(text)).toBe(pageNumber);
  });

  it.each([undefined, '', '0', '-1', '1.5', '2x', 'abc', ' 2', '99999999999'])(
    'takes %s as the first page',
    (text) => {
      expect(toPageNumber(text)).toBe(1);
    },
  );
});

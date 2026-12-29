import { toPageNumber } from './page-number';

describe('toPageNumber', () => {
  it.each([
    ['1', 1],
    ['3', 3],
    ['20', 20],
    ['123456', 123456],
  ])('reads "%s"', (text, pageNumber) => {
    expect(toPageNumber(text)).toBe(pageNumber);
  });

  it.each([undefined, '', '0', '-1', '1.5', '2x', 'abc', ' 2', '1234567'])(
    'takes %s as the first page',
    (text) => {
      expect(toPageNumber(text)).toBe(1);
    },
  );
});

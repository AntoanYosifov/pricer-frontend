import { badgeLabel } from './badge-label';
import { BadgeType } from './product';

describe('badgeLabel', () => {
  it.each<[BadgeType, number | null, string]>([
    ['LOWEST_SEEN', 30, "Lowest we've seen"],
    ['GOOD_PRICE', 20.4, 'Good price, 20% below usual'],
    ['GOOD_PRICE', null, 'Good price'],
    ['NORMAL', 3, 'Around its normal price'],
    ['HIGHER_THAN_USUAL', -15, 'Higher than usual'],
    ['STILL_LEARNING', null, 'Still learning this price'],
    ['NO_CURRENT_PRICE', null, 'No current price'],
  ])('%s with %s percent reads "%s"', (type, percentBelowUsual, label) => {
    expect(badgeLabel({ type, usualPrice: 2.5, percentBelowUsual })).toBe(label);
  });
});

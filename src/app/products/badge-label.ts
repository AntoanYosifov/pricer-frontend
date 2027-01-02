import { Badge } from './product';

export function badgeLabel(badge: Badge): string {
  switch (badge.type) {
    case 'LOWEST_SEEN':
      return "Lowest we've seen";
    case 'GOOD_PRICE':
      return badge.percentBelowUsual === null
        ? 'Good price'
        : `Good price, ${String(Math.round(badge.percentBelowUsual))}% below usual`;
    case 'NORMAL':
      return 'Around its normal price';
    case 'HIGHER_THAN_USUAL':
      return badge.percentBelowUsual === null
        ? 'Higher than usual'
        : `${String(Math.round(-badge.percentBelowUsual))}% above usual`;
    case 'STILL_LEARNING':
      return 'Still learning this price';
    case 'NO_CURRENT_PRICE':
    default:
      return "Can't judge this price";
  }
}

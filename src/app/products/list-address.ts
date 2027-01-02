import { findGroup } from './product-groups';

/** The part of the address that says which list the reader sees. */
export interface ListAddress {
  page?: number;
  search?: string;
  group?: string;
}

/**
 * A link to a product keeps the address of its list in the browser's history entry. So the way back stays right after
 * the reader has looked at another list and returned to the product with Back.
 */
export function toHistoryState(list: ListAddress): { list: ListAddress } {
  return { list };
}

/** Empty, which means all products, when the reader didn't come from a list. Anyone can write into the history. */
export function fromHistoryState(state: unknown): ListAddress {
  const list = fieldOf(state, 'list');
  const [page, search, group] = ['page', 'search', 'group'].map((name) => fieldOf(list, name));
  return {
    ...(typeof page === 'number' && page > 1 ? { page } : {}),
    ...(typeof search === 'string' && search !== '' ? { search } : {}),
    ...(typeof group === 'string' && findGroup(group) ? { group } : {}),
  };
}

function fieldOf(value: unknown, name: string): unknown {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)[name]
    : undefined;
}

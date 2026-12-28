/** Anyone can type anything into the address bar: whatever is no page number means the first page. */
export function toPageNumber(text: string | undefined): number {
  return text !== undefined && /^[1-9]\d{0,5}$/.test(text) ? Number(text) : 1;
}

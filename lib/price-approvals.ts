// Prices are hidden on every public page by default.
// To show the price of one piece, add its slug (the last part of its URL) to this list.
// Example: 'cartier-ballon-bleu-33-wsbb0044'
const approvedPriceSlugs: readonly string[] = []

export function isPriceApproved(slug: string) {
  return approvedPriceSlugs.includes(slug)
}

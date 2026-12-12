import 'server-only'

/**
 * The public site shows only lots the owner imported from their spreadsheet.
 * No import has run yet, so this set is empty: every existing listing stays in
 * the content files but returns 404 publicly (collections, search, sitemap,
 * structured data, product URLs, auction catalogues).
 */
const IMPORTED_LOT_SLUGS: ReadonlySet<string> = new Set<string>()

export function isImportedLot(slug: string) {
  return IMPORTED_LOT_SLUGS.has(slug)
}

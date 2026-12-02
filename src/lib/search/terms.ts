/** Words of a search. Order does not matter; every returned word must match. */
export function searchTerms(raw: string): string[] {
  const terms = raw.trim().split(/\s+/).filter((term) => term.length > 0);
  if (terms.join("").length < 2) return [];
  return terms;
}

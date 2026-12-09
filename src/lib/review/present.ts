import type { LineSuggestion } from "./checks.ts";

export function sharedClub(clubs: readonly (string | null | undefined)[]): string {
  const values = clubs.map((club) => club?.trim() ?? "");
  const first = values[0] ?? "";
  return values.every((value) => value === first) ? first : "";
}

export function roundOptions(
  catalogue: readonly { code: string; name: string }[],
  currentCode: string,
): { code: string; label: string }[] {
  const options = catalogue.map((round) => ({ code: round.code, label: round.name }));
  if (options.some((option) => option.code === currentCode)) return options;
  return [{ code: currentCode, label: currentCode || "Unknown round" }, ...options];
}

export function orderForReview<T extends { id: string }>(
  lines: readonly T[],
  suggestions: readonly (readonly LineSuggestion[])[],
): { line: T; suggestions: LineSuggestion[] }[] {
  return lines
    .map((line, index) => ({ line, suggestions: [...(suggestions[index] ?? [])] }))
    .sort(byFlagThenId);
}

function byFlagThenId<T extends { id: string }>(
  left: { line: T; suggestions: LineSuggestion[] },
  right: { line: T; suggestions: LineSuggestion[] },
): number {
  const flag = Number(right.suggestions.length > 0) - Number(left.suggestions.length > 0);
  if (flag !== 0) return flag;
  if (left.line.id < right.line.id) return -1;
  if (left.line.id > right.line.id) return 1;
  return 0;
}

export function suggestionText(suggestions: readonly LineSuggestion[]): string {
  return suggestions.map((suggestion) => suggestion.message).join(" ");
}

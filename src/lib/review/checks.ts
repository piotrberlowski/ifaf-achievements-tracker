export type ReviewLine = {
  membershipNumber: string;
  archerName: string;
};

export type KnownArcher = {
  membershipNumber: string;
  officialName: string;
};

export type ReviewBook = {
  byNumber: ReadonlyMap<string, KnownArcher>;
  archers: readonly KnownArcher[];
};

export type LineSuggestion = {
  code: string;
  message: string;
};

export type LineCheck = (line: ReviewLine, book: ReviewBook) => LineSuggestion | null;

export function applyLineChecks(
  lines: readonly ReviewLine[],
  book: ReviewBook,
  checks: readonly LineCheck[],
): LineSuggestion[][] {
  return lines.map((line) =>
    checks.flatMap((check) => {
      const suggestion = check(line, book);
      return suggestion ? [suggestion] : [];
    }),
  );
}

export function unknownArcherCheck(line: ReviewLine, book: ReviewBook): LineSuggestion | null {
  const number = line.membershipNumber.trim();
  if (book.byNumber.has(number)) return null;
  if (!number) return { code: "unknown-archer", message: "No archer has that number." };
  return { code: "unknown-archer", message: `No archer has membership ${number}.` };
}

export function nameMembershipCheck(
  sameName: (left: string, right: string) => boolean,
): LineCheck {
  return (line, book) => nameMembershipSuggestion(line, book, sameName);
}

function nameMembershipSuggestion(
  line: ReviewLine,
  book: ReviewBook,
  sameName: (left: string, right: string) => boolean,
): LineSuggestion | null {
  const message = [officialNameNote(line, book, sameName), otherNumberNote(line, book, sameName)]
    .filter((note) => note)
    .join(" ");
  if (!message) return null;
  return { code: "name-membership", message };
}

function officialNameNote(
  line: ReviewLine,
  book: ReviewBook,
  sameName: (left: string, right: string) => boolean,
): string | null {
  const known = book.byNumber.get(line.membershipNumber.trim());
  if (!known || sameName(line.archerName, known.officialName)) return null;
  return `Membership ${known.membershipNumber} is ${known.officialName}.`;
}

function otherNumberNote(
  line: ReviewLine,
  book: ReviewBook,
  sameName: (left: string, right: string) => boolean,
): string | null {
  const name = line.archerName.trim();
  if (!name) return null;
  const number = line.membershipNumber.trim();
  const matches = book.archers.filter(
    (archer) => archer.membershipNumber !== number && sameName(name, archer.officialName),
  );
  if (matches.length === 0) return null;
  return `This name is membership ${matches.map((archer) => archer.membershipNumber).join(", ")}.`;
}

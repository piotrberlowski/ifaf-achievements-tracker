export type ResultLineDraft = {
  membershipNumber: string;
  archerName: string;
  club: string | null;
  classCode: string;
  bowStyleCode: string | null;
  ageDivisionCode: string | null;
  gender: "male" | "female" | null;
  score: number | null;
};

export type ResultDraft = {
  name: string;
  startsOn: Date | null;
  roundCode: string;
  lines: ResultLineDraft[];
};

export type ResultsParse =
  | { ok: true; draft: ResultDraft }
  | { ok: false; message: string };

export function resultsFailure(message: string): { ok: false; message: string } {
  return { ok: false, message };
}

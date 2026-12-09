import { parseCalendarDate } from "./dates.ts";
import { integerScore } from "./cells.ts";
import { submittedMembershipNumber } from "./membership.ts";
import { parseClassCode } from "../reference/parse-class-code.ts";
import { resultsFailure, type ResultLineDraft, type ResultsParse } from "./results-draft.ts";
import { shootRoundCode } from "./shoot-round.ts";

const REQUIRED = [
  "name",
  "date",
  "round",
  "club",
  "membershipnumber",
  "archername",
  "classcode",
  "score",
];

const SHARED = ["name", "date", "round"] as const;

type CsvRow = {
  name: string;
  date: string;
  round: string;
  club: string;
  membershipNumber: string;
  archerName: string;
  classCode: string;
  score: string;
};

export function parseResultsCsv(text: string): ResultsParse {
  const table = csvTable(text);
  if (table.length === 0) return resultsFailure("This file has no result rows.");
  const index = headerIndex(table[0]);
  if (!index) {
    return resultsFailure(
      "The CSV header must include name, date, round, club, membershipNumber, archerName, classCode, and score.",
    );
  }
  const data = table.slice(1).map((row) => readRow(row, index)).filter((row) => row !== null);
  if (data.length === 0) return resultsFailure("This file has no result rows.");
  const drift = SHARED.find((column) => columnDrifts(data, column));
  if (drift) return resultsFailure(`Every row must use the same ${drift}.`);
  return { ok: true, draft: draftFrom(data) };
}

function csvTable(text: string): string[][] {
  return text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "")
    .map(splitCsvLine);
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const step = csvChar(line, index, quoted, current);
    current = step.current;
    quoted = step.quoted;
    index = step.index;
    if (step.push) {
      cells.push(current.trim());
      current = "";
    }
  }
  cells.push(current.trim());
  return cells;
}

function csvChar(line: string, index: number, quoted: boolean, current: string) {
  const char = line[index];
  if (char === '"') return quotedQuote(line, index, quoted, current);
  if (char === "," && !quoted) return { current, quoted, index, push: true };
  return { current: current + char, quoted, index, push: false };
}

function quotedQuote(line: string, index: number, quoted: boolean, current: string) {
  if (quoted && line[index + 1] === '"') {
    return { current: `${current}"`, quoted, index: index + 1, push: false };
  }
  return { current, quoted: !quoted, index, push: false };
}

function headerIndex(headers: string[]): Map<string, number> | null {
  const index = new Map<string, number>();
  headers.forEach((header, position) => {
    const key = header.trim().toLowerCase();
    if (key) index.set(key, position);
  });
  if (REQUIRED.every((name) => index.has(name))) return index;
  return null;
}

function readRow(row: string[], index: Map<string, number>): CsvRow | null {
  const parsed = {
    name: cell(row, index, "name"),
    date: cell(row, index, "date"),
    round: cell(row, index, "round"),
    club: cell(row, index, "club"),
    membershipNumber: cell(row, index, "membershipnumber"),
    archerName: cell(row, index, "archername"),
    classCode: cell(row, index, "classcode"),
    score: cell(row, index, "score"),
  };
  if (!parsed.membershipNumber && !parsed.archerName && !parsed.classCode && !parsed.score) return null;
  return parsed;
}

function cell(row: string[], index: Map<string, number>, key: string): string {
  return (row[index.get(key) ?? -1] ?? "").trim();
}

function columnDrifts(rows: CsvRow[], column: (typeof SHARED)[number]): boolean {
  const first = rows[0][column];
  return rows.some((row) => row[column] !== first);
}

function draftFrom(rows: CsvRow[]) {
  const first = rows[0];
  return {
    name: first.name || "Untitled tournament",
    startsOn: parseCalendarDate(first.date),
    roundCode: shootRoundCode(first.round),
    lines: rows.map(lineFrom),
  };
}

function lineFrom(row: CsvRow): ResultLineDraft {
  return {
    membershipNumber: submittedMembershipNumber(row.membershipNumber),
    archerName: row.archerName,
    club: row.club || null,
    score: integerScore(row.score),
    ...classFields(row.classCode),
  };
}

function classFields(raw: string): Pick<ResultLineDraft, "classCode" | "bowStyleCode" | "ageDivisionCode" | "gender"> {
  const parsed = parseClassCode(raw);
  if (!parsed) {
    return { classCode: raw || "Unresolved", bowStyleCode: null, ageDivisionCode: null, gender: null };
  }
  return {
    classCode: raw,
    bowStyleCode: parsed.bowStyleCode,
    ageDivisionCode: parsed.ageDivisionCode,
    gender: parsed.gender,
  };
}

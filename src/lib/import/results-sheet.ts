import type ExcelJS from "exceljs";
import { bowStyles } from "../reference/catalog.ts";
import { bowStyleCodeFromLabel } from "./labels.ts";
import { cellScalar, cellText, columnCount, integerScore, readWorkbook, rowCount } from "./cells.ts";
import { parseShotWhen } from "./dates.ts";
import { submittedMembershipNumber } from "./membership.ts";
import { resultsFailure, type ResultLineDraft, type ResultsParse } from "./results-draft.ts";
import { shootRoundCode } from "./shoot-round.ts";

const HOST_LABEL = /^host club\b\s*:?\s*(.*)$/i;
const DATE_LABEL = /^date\b\s*:?\s*(.*)$/i;
const ROUND_LABEL = /^round\b\s*:?\s*(.*)$/i;
const TRAILING_ROUND = /^(.*\S)\s+round\s*:\s*$/i;
const DIVISION = /^(?:\d+\.\s*)?(senior|veteran|adult|young adult|junior|cub)\s+(male|female)\b/i;
const AGE_CODES: Record<string, string> = {
  cub: "C",
  junior: "J",
  "young adult": "YA",
  adult: "A",
  veteran: "V",
  senior: "S",
};

type Columns = { name: number; membership: number; club: number; score: number; style: string | null };
type FoundCell = { row: number; column: number; remainder: string };

export async function parseResultsSheet(source: Buffer): Promise<ResultsParse> {
  const workbook = await readWorkbook(source);
  const found = workbook.worksheets
    .map((sheet) => ({ sheet, club: hostClub(sheet) }))
    .find((item) => item.club);
  if (!found?.club) return resultsFailure("This workbook has no host club.");
  const lines = readLines(found.sheet);
  if (lines.length === 0) return resultsFailure("This file has no result rows.");
  const roundLabel = roundText(found.sheet);
  return {
    ok: true,
    draft: {
      name: `${found.club} — ${roundLabel || "results"}`,
      startsOn: parseShotWhen(dateValue(found.sheet)).startsOn,
      roundCode: shootRoundCode(roundLabel),
      lines,
    },
  };
}

function hostClub(sheet: ExcelJS.Worksheet): string | null {
  const found = findCell(sheet, HOST_LABEL);
  if (!found) return null;
  return found.remainder || textValue(neighborScalar(sheet, found.row, found.column)) || null;
}

function dateValue(sheet: ExcelJS.Worksheet): unknown {
  const found = findCell(sheet, DATE_LABEL);
  if (!found) return null;
  if (found.remainder) return found.remainder;
  return neighborScalar(sheet, found.row, found.column);
}

function roundText(sheet: ExcelJS.Worksheet): string {
  return leadingRound(sheet) || trailingRound(sheet);
}

function leadingRound(sheet: ExcelJS.Worksheet): string {
  const leading = findCell(sheet, ROUND_LABEL);
  if (!leading) return "";
  return leading.remainder || textValue(neighborScalar(sheet, leading.row, leading.column));
}

function trailingRound(sheet: ExcelJS.Worksheet): string {
  return findCell(sheet, TRAILING_ROUND)?.remainder ?? "";
}

function findCell(sheet: ExcelJS.Worksheet, pattern: RegExp): FoundCell | null {
  for (let row = 1; row <= rowCount(sheet); row += 1) {
    const found = findInRow(sheet, row, pattern);
    if (found) return found;
  }
  return null;
}

function findInRow(sheet: ExcelJS.Worksheet, row: number, pattern: RegExp): FoundCell | null {
  for (let column = 1; column <= columnCount(sheet); column += 1) {
    const match = pattern.exec(cellText(sheet.getRow(row).getCell(column)));
    if (match) return { row, column, remainder: (match[1] ?? "").trim() };
  }
  return null;
}

function neighborScalar(sheet: ExcelJS.Worksheet, row: number, column: number): unknown {
  for (let current = column + 1; current <= columnCount(sheet); current += 1) {
    const value = cellScalar(sheet.getRow(row).getCell(current));
    if (present(value)) return value;
  }
  return cellScalar(sheet.getRow(row + 1).getCell(column));
}

function present(value: unknown): boolean {
  if (value == null) return false;
  if (typeof value === "string") return value.trim() !== "";
  return true;
}

function textValue(value: unknown): string {
  if (value == null || value instanceof Date) return "";
  return String(value).trim();
}

function readLines(sheet: ExcelJS.Worksheet): ResultLineDraft[] {
  const lines: ResultLineDraft[] = [];
  let style: string | null = null;
  let columns: Columns | null = null;
  for (let rowNumber = 1; rowNumber <= rowCount(sheet); rowNumber += 1) {
    const step = nextRow(sheet, rowNumber, style, columns);
    style = step.style;
    columns = step.columns;
    if (step.line) lines.push(step.line);
  }
  return lines;
}

function nextRow(
  sheet: ExcelJS.Worksheet,
  rowNumber: number,
  style: string | null,
  columns: Columns | null,
): { style: string | null; columns: Columns | null; line: ResultLineDraft | null } {
  const header = headerColumns(sheet, rowNumber, style);
  if (header) return { style: header.style, columns: header, line: null };
  const row = sheet.getRow(rowNumber);
  const styled = styleOnRow(row);
  if (styled && !rowHasResult(row, columns)) return { style: styled, columns, line: null };
  if (!columns) return { style, columns, line: null };
  return { style, columns, line: lineFromRow(row, { ...columns, style }) };
}

function headerColumns(sheet: ExcelJS.Worksheet, rowNumber: number, style: string | null): Columns | null {
  const row = sheet.getRow(rowNumber);
  const membership = findHeader(row, /^membership\b/i);
  if (!membership) return null;
  return columnsFrom(row, membership, style);
}

function columnsFrom(row: ExcelJS.Row, membership: number, style: string | null): Columns {
  return {
    membership,
    name: columnOr(findHeader(row, /^name\b/i), Math.max(1, membership - 1)),
    club: columnOr(findHeader(row, /^club\b/i), membership + 1),
    score: columnOr(findHeader(row, /^score\b/i), membership + 2),
    style: styleOnRow(row) ?? style,
  };
}

function columnOr(found: number | null, fallback: number): number {
  return found ?? fallback;
}

function findHeader(row: ExcelJS.Row, pattern: RegExp): number | null {
  for (let column = 1; column <= columnCount(row.worksheet); column += 1) {
    if (pattern.test(cellText(row.getCell(column)))) return column;
  }
  return null;
}

function styleOnRow(row: ExcelJS.Row): string | null {
  for (let column = 1; column <= columnCount(row.worksheet); column += 1) {
    const code = styleCodeFromText(cellText(row.getCell(column)));
    if (code) return code;
  }
  return null;
}

function styleCodeFromText(text: string): string | null {
  const paren = /\(([^)]+)\)/.exec(text);
  const fromParen = paren ? codeFromParen(paren[1]) : null;
  if (fromParen) return fromParen;
  const label = text.replace(/^\d+\.\s*/, "").replace(/\([^)]*\)/g, " ");
  return bowStyleCodeFromLabel(label);
}

function codeFromParen(raw: string): string | null {
  const compact = raw.toUpperCase().replace(/\s+/g, "");
  if (compact.includes("IFAA") || compact.includes("IFAF")) return "TR";
  const code = compact.replace(/[^A-Z0-9-]/g, "");
  return bowStyles.some((style) => style.code === code) ? code : null;
}

function rowHasResult(row: ExcelJS.Row, columns: Columns | null): boolean {
  if (!columns) return false;
  const name = cellText(row.getCell(columns.name));
  const membership = cellText(row.getCell(columns.membership));
  return Boolean(name || membership);
}

function lineFromRow(row: ExcelJS.Row, columns: Columns): ResultLineDraft | null {
  const name = cellText(row.getCell(columns.name));
  const membership = submittedMembershipNumber(cellText(row.getCell(columns.membership)));
  if (skipResultRow(name, membership)) return null;
  const divisionText = divisionLabel(row, columns.name);
  return {
    archerName: name,
    membershipNumber: membership,
    club: textValue(cellScalar(row.getCell(columns.club))) || null,
    score: integerScore(cellScalar(row.getCell(columns.score))),
    ...classified(divisionText, columns.style),
  };
}

function skipResultRow(name: string, membership: string): boolean {
  const values = [name, membership];
  if (values.some((value) => /^no competitors$/i.test(value))) return true;
  return values.every((value) => value.length === 0);
}

function divisionLabel(row: ExcelJS.Row, nameColumn: number): string {
  for (let column = 1; column < nameColumn; column += 1) {
    const text = cellText(row.getCell(column));
    if (DIVISION.test(text)) return text;
  }
  return "";
}

function classified(
  divisionText: string,
  style: string | null,
): Pick<ResultLineDraft, "classCode" | "bowStyleCode" | "ageDivisionCode" | "gender"> {
  const division = divisionParts(divisionText);
  if (!division || !style) return unresolvedClass(divisionText, style);
  return resolvedClass(division, style);
}

function unresolvedClass(
  divisionText: string,
  style: string | null,
): Pick<ResultLineDraft, "classCode" | "bowStyleCode" | "ageDivisionCode" | "gender"> {
  return {
    classCode: divisionText || style || "Unresolved",
    bowStyleCode: null,
    ageDivisionCode: null,
    gender: null,
  };
}

function resolvedClass(
  division: { age: string; gender: "male" | "female" },
  style: string,
): Pick<ResultLineDraft, "classCode" | "bowStyleCode" | "ageDivisionCode" | "gender"> {
  const mark = division.gender === "female" ? "F" : "M";
  return {
    classCode: `${division.age}${mark}${style}`,
    bowStyleCode: style,
    ageDivisionCode: division.age,
    gender: division.gender,
  };
}

function divisionParts(text: string): { age: string; gender: "male" | "female" } | null {
  const match = DIVISION.exec(text.trim());
  if (!match) return null;
  const age = AGE_CODES[match[1].toLowerCase()];
  if (!age) return null;
  return { age, gender: match[2].toLowerCase() === "female" ? "female" : "male" };
}

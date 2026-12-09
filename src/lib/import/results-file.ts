import { parseResultsCsv } from "./results-csv.ts";
import { parseResultsSheet } from "./results-sheet.ts";
import { resultsFailure, type ResultDraft, type ResultsParse } from "./results-draft.ts";

export const MAX_RESULTS_BYTES = 5 * 1024 * 1024;

export type ResultsUpload =
  | { ok: true; source: "csv" | "xlsx"; draft: ResultDraft }
  | { ok: false; message: string };

export function resultsFileProblem(name: string, size: number): string | null {
  if (size <= 0) return "Choose a results file.";
  if (size > MAX_RESULTS_BYTES) return "The file must be 5 MiB or smaller.";
  if (resultsSource(name)) return null;
  return "Upload an .xlsx workbook or a .csv file.";
}

export async function parseResultsFile(name: string, bytes: Buffer): Promise<ResultsUpload> {
  const problem = resultsFileProblem(name, bytes.length);
  if (problem) return resultsFailure(problem);
  const source = resultsSource(name);
  const parsed = await parseBySource(source, bytes);
  if (!parsed.ok) return parsed;
  return { ok: true, source: source ?? "csv", draft: parsed.draft };
}

function resultsSource(name: string): "csv" | "xlsx" | null {
  const lower = name.toLowerCase();
  if (lower.endsWith(".xlsx")) return "xlsx";
  if (lower.endsWith(".csv")) return "csv";
  return null;
}

async function parseBySource(source: "csv" | "xlsx" | null, bytes: Buffer): Promise<ResultsParse> {
  if (source === "xlsx") return parseResultsSheet(bytes);
  if (source === "csv") return parseResultsCsv(bytes.toString("utf8"));
  return resultsFailure("Upload an .xlsx workbook or a .csv file.");
}

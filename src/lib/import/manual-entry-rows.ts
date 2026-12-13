import type { DivisionGender, Prisma } from "@prisma/client";
import type { ResultLineDraft } from "./results-draft.ts";
import type { ReferenceMaps } from "./reference.ts";

export function manualEntryBatches(
  submissionId: string,
  lines: ResultLineDraft[],
  maps: ReferenceMaps,
  size: number,
): Prisma.SubmissionEntryCreateManyInput[][] {
  const rows = lines.map((line, index) => entryData(submissionId, index, line, maps));
  return chunkRows(rows, size);
}

function chunkRows<T>(rows: T[], size: number): T[][] {
  const batches: T[][] = [];
  for (let start = 0; start < rows.length; start += size) {
    batches.push(rows.slice(start, start + size));
  }
  return batches;
}

function entryData(
  submissionId: string,
  index: number,
  line: ResultLineDraft,
  maps: ReferenceMaps,
): Prisma.SubmissionEntryCreateManyInput {
  return {
    id: `${submissionId}-${String(index).padStart(4, "0")}`,
    submissionId,
    membershipNumber: line.membershipNumber,
    archerName: line.archerName,
    club: line.club,
    classCode: line.classCode,
    score: line.score,
    ...classIds(line, maps),
  };
}

function classIds(
  line: ResultLineDraft,
  maps: ReferenceMaps,
): { bowStyleId: string | null; ageDivisionId: string | null; gender: DivisionGender | null } {
  const ready = readyClass(line);
  if (!ready) return emptyClass();
  return mappedClass(ready.bowStyleCode, ready.ageDivisionCode, ready.gender, maps);
}

function readyClass(
  line: ResultLineDraft,
): { bowStyleCode: string; ageDivisionCode: string; gender: DivisionGender } | null {
  if (!line.bowStyleCode) return null;
  if (!line.ageDivisionCode) return null;
  if (!line.gender) return null;
  return { bowStyleCode: line.bowStyleCode, ageDivisionCode: line.ageDivisionCode, gender: line.gender };
}

function emptyClass(): { bowStyleId: null; ageDivisionId: null; gender: null } {
  return { bowStyleId: null, ageDivisionId: null, gender: null };
}

function mappedClass(
  bowStyleCode: string,
  ageDivisionCode: string,
  gender: DivisionGender,
  maps: ReferenceMaps,
): { bowStyleId: string | null; ageDivisionId: string | null; gender: DivisionGender } {
  return {
    bowStyleId: maps.bowStyleId.get(bowStyleCode) ?? null,
    ageDivisionId: maps.ageDivisionId.get(ageDivisionCode) ?? null,
    gender,
  };
}

import type { DivisionGender, Prisma, SubmissionStatus } from "@prisma/client";
import { currentArcherName } from "@/lib/gains/name";
import type { ResultDraft, ResultLineDraft } from "@/lib/import/results-draft";
import { loadReferenceMaps, type ReferenceMaps } from "@/lib/import/reference";
import { getPrisma } from "@/lib/prisma";
import type { ReviewBook } from "@/lib/review/checks";

export type PendingSummary = {
  id: string;
  name: string;
  startsOn: string | null;
  roundCode: string;
  lineCount: number;
};

export type ReviewEntry = {
  id: string;
  membershipNumber: string;
  archerName: string;
  club: string | null;
  classCode: string;
  score: number | null;
};

export type ReviewSubmission = {
  id: string;
  status: SubmissionStatus;
  name: string;
  startsOn: string | null;
  roundCode: string;
  entries: ReviewEntry[];
};

export type LineEdit = {
  id: string;
  membershipNumber: string;
  archerName: string;
};

type WriteResult = { ok: true } | { ok: false; message: string };

const manualInclude = {
  competition: true,
  entries: { orderBy: { id: "asc" as const } },
} satisfies Prisma.ScoreSubmissionInclude;

type ManualSubmission = Prisma.ScoreSubmissionGetPayload<{ include: typeof manualInclude }>;

export async function listPendingManualSubmissions(): Promise<PendingSummary[]> {
  const rows = await getPrisma().scoreSubmission.findMany({
    where: { status: "pending", source: { in: ["csv", "xlsx"] } },
    include: { competition: true, _count: { select: { entries: true } } },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((row) => ({
    id: row.id,
    name: row.competition.name,
    startsOn: isoDate(row.competition.startsOn),
    roundCode: row.competition.roundCode,
    lineCount: row._count.entries,
  }));
}

export async function readManualSubmission(id: string): Promise<ReviewSubmission | null> {
  const submission = await manualSubmission(id);
  if (!submission) return null;
  return toReview(submission);
}

export async function selectableRounds(): Promise<{ code: string; name: string }[]> {
  return getPrisma().round.findMany({
    where: { displayOnly: false },
    select: { code: true, name: true },
    orderBy: { name: "asc" },
  });
}

export async function loadReviewBook(): Promise<ReviewBook> {
  const people = await getPrisma().person.findMany({
    select: {
      membershipNumber: true,
      names: { select: { fullName: true, approvedAt: true, createdAt: true } },
    },
  });
  const archers = people.map((person) => ({
    membershipNumber: person.membershipNumber,
    officialName: currentArcherName(person.names),
  }));
  return { archers, byNumber: new Map(archers.map((archer) => [archer.membershipNumber, archer])) };
}

export async function createManualSubmission(
  source: "csv" | "xlsx",
  draft: ResultDraft,
): Promise<{ id: string }> {
  const prisma = getPrisma();
  const maps = await loadReferenceMaps(prisma);
  return prisma.$transaction(async (tx) => {
    const competition = await tx.competition.create({
      data: {
        name: draft.name,
        startsOn: draft.startsOn,
        roundCode: draft.roundCode,
        roundId: maps.round.get(draft.roundCode)?.id ?? null,
      },
    });
    const submission = await tx.scoreSubmission.create({
      data: { competitionId: competition.id, source, status: "pending" },
    });
    for (const [index, line] of draft.lines.entries()) {
      await tx.submissionEntry.create({ data: entryData(submission.id, index, line, maps) });
    }
    return { id: submission.id };
  });
}

export async function resolveRound(
  current: string,
  posted: string,
): Promise<{ roundCode: string; roundId: string | null } | null> {
  const code = posted.trim();
  const round = await getPrisma().round.findUnique({ where: { code } });
  return liveRound(round) ?? keptRound(round, code, current);
}

function liveRound(
  round: { code: string; id: string; displayOnly: boolean } | null,
): { roundCode: string; roundId: string } | null {
  if (!round || round.displayOnly) return null;
  return { roundCode: round.code, roundId: round.id };
}

function keptRound(
  round: { id: string } | null,
  code: string,
  current: string,
): { roundCode: string; roundId: string | null } | null {
  if (code !== current) return null;
  return { roundCode: current, roundId: round?.id ?? null };
}

export async function updatePendingHeader(input: {
  submissionId: string;
  name: string;
  startsOn: Date | null;
  roundCode: string;
  roundId: string | null;
  club: string | null;
}): Promise<WriteResult> {
  const submission = await editableSubmission(input.submissionId);
  if (!submission.ok) return submission;
  const prisma = getPrisma();
  await prisma.$transaction([
    prisma.competition.update({
      where: { id: submission.competitionId },
      data: {
        name: input.name,
        startsOn: input.startsOn,
        roundCode: input.roundCode,
        roundId: input.roundId,
      },
    }),
    prisma.submissionEntry.updateMany({
      where: { submissionId: submission.id },
      data: { club: input.club },
    }),
  ]);
  return { ok: true };
}

export async function updatePendingLines(submissionId: string, lines: LineEdit[]): Promise<WriteResult> {
  const submission = await editableSubmission(submissionId);
  if (!submission.ok) return submission;
  const known = new Set(submission.entries.map((entry) => entry.id));
  if (lines.some((line) => !known.has(line.id))) {
    return { ok: false, message: "A result line is not on this submission." };
  }
  const prisma = getPrisma();
  await prisma.$transaction(
    lines.map((line) =>
      prisma.submissionEntry.update({
        where: { id: line.id },
        data: { membershipNumber: line.membershipNumber, archerName: line.archerName },
      }),
    ),
  );
  return { ok: true };
}

async function editableSubmission(
  id: string,
): Promise<({ ok: true } & ManualSubmission) | { ok: false; message: string }> {
  const submission = await manualSubmission(id);
  if (!submission) return { ok: false, message: "This submission is not available." };
  if (submission.status !== "pending") {
    return { ok: false, message: "This submission can no longer be edited." };
  }
  return { ...submission, ok: true };
}

async function manualSubmission(id: string): Promise<ManualSubmission | null> {
  return getPrisma().scoreSubmission.findFirst({
    where: { id, source: { in: ["csv", "xlsx"] } },
    include: manualInclude,
  });
}

function toReview(submission: ManualSubmission): ReviewSubmission {
  return {
    id: submission.id,
    status: submission.status,
    name: submission.competition.name,
    startsOn: isoDate(submission.competition.startsOn),
    roundCode: submission.competition.roundCode,
    entries: submission.entries.map((entry) => ({
      id: entry.id,
      membershipNumber: entry.membershipNumber,
      archerName: entry.archerName,
      club: entry.club,
      classCode: entry.classCode,
      score: entry.score,
    })),
  };
}

function entryData(
  submissionId: string,
  index: number,
  line: ResultLineDraft,
  maps: ReferenceMaps,
): Prisma.SubmissionEntryUncheckedCreateInput {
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

function isoDate(value: Date | null): string | null {
  if (!value) return null;
  return value.toISOString().slice(0, 10);
}

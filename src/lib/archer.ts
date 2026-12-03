import type { DivisionGender, Prisma, RecordStanding } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { targetsForClass, type ClassStanding } from "./gains/targets.ts";
import { getPrisma } from "./prisma.ts";
import {
  applyPinConfirmations,
  buildTracks,
  classifyScores,
  writtenClassCode,
  type ArcherScore,
  type ClassifiedScore,
  type Gender,
  type HistoricalScore,
  type HeldRecord,
  type PinConfirmation,
  type ProgressionTrack,
} from "./gains/classify.ts";
import { currentArcherName } from "./gains/name.ts";
import { searchTerms } from "./search/terms.ts";

export type ArcherProfile = {
  membershipNumber: string;
  name: string;
  records: HeldRecord[];
  tracks: ProgressionTrack[];
};

export type ArcherDetail = ArcherProfile & {
  scorecard: ClassifiedScore[];
};

export type ArcherMatch = {
  membershipNumber: string;
  name: string;
};

const scoreInclude = {
  competition: { include: { round: { include: { awardTrack: true } } } },
  bowStyle: true,
  ageDivision: true,
} satisfies Prisma.ScoreInclude;

type ScoreRow = Prisma.ScoreGetPayload<{ include: typeof scoreInclude }>;

type ClassKey = {
  roundId: string;
  bowStyleId: string;
  ageDivisionId: string;
  gender: DivisionGender;
};

export const loadArcher = cache(async (membershipNumber: string): Promise<ArcherDetail | null> => {
  const number = membershipNumber.trim();
  if (!number) return null;
  const person = await getPrisma().person.findUnique({
    where: { membershipNumber: number },
    include: { names: true },
  });
  if (!person) return null;

  const [scores, awards] = await Promise.all([
    getPrisma().score.findMany({
      where: { personId: person.id, voidance: { is: null } },
      include: scoreInclude,
    }),
    getPrisma().gainsAward.findMany({
      where: { personId: person.id },
      include: { awardTrack: true, bowStyle: true, ageDivision: true },
    }),
  ]);
  const described = describeScores(scores);
  const [history, records, standings] = await Promise.all([
    loadHistory(described.keys),
    loadHeld(person.id),
    loadClassStandings(described.shots),
  ]);
  const scorecard = classifyScores(described.shots, history).sort(byShotDesc);
  const confirmations = awards.map(toConfirmation);
  return {
    membershipNumber: person.membershipNumber,
    name: currentArcherName(person.names),
    records,
    tracks: withStandingTargets(
      applyPinConfirmations(buildTracks(scorecard), confirmations),
      standings,
    ),
    scorecard,
  };
});

export const loadPublicArcher = unstable_cache(
  async (membershipNumber: string): Promise<ArcherProfile | null> => {
    const archer = await loadArcher(membershipNumber);
    if (!archer) return null;
    return {
      membershipNumber: archer.membershipNumber,
      name: archer.name,
      records: archer.records,
      tracks: archer.tracks,
    };
  },
  ["public-archer"],
  { revalidate: 3600 },
);

export async function searchArchers(raw: string): Promise<ArcherMatch[]> {
  const terms = searchTerms(raw);
  if (terms.length === 0) return [];
  const people = await getPrisma().person.findMany({
    where: { AND: terms.map(matchesTerm) },
    include: { names: true },
    orderBy: { membershipNumber: "asc" },
    take: 25,
  });
  return people
    .map((person) => ({
      membershipNumber: person.membershipNumber,
      name: currentArcherName(person.names),
    }))
    .sort((left, right) => left.name.localeCompare(right.name, "en"));
}

function matchesTerm(term: string) {
  return {
    OR: [
      { membershipNumber: { contains: term, mode: "insensitive" as const } },
      { names: { some: { fullName: { contains: term, mode: "insensitive" as const } } } },
    ],
  };
}

function describeScores(scores: ScoreRow[]): { shots: ArcherScore[]; keys: ClassKey[] } {
  const keys = new Map<string, ClassKey>();
  const shots = scores.map((score) => {
    rememberClass(keys, score);
    return toArcherScore(score);
  });
  return { shots, keys: [...keys.values()] };
}

function rememberClass(keys: Map<string, ClassKey>, score: ScoreRow): void {
  const roundId = score.competition.round?.id;
  if (!roundId) return;
  keys.set(`${roundId}\0${score.bowStyleId}\0${score.ageDivisionId}\0${score.gender}`, {
    roundId,
    bowStyleId: score.bowStyleId,
    ageDivisionId: score.ageDivisionId,
    gender: score.gender,
  });
}

function toArcherScore(score: ScoreRow): ArcherScore {
  const round = score.competition.round;
  const gender = asGender(score.gender);
  return {
    id: score.id,
    roundCode: round?.code ?? "",
    roundName: round?.name ?? "Unknown round",
    awardTrackCode: round?.awardTrack.code ?? "",
    awardTrackName: round?.awardTrack.name ?? "",
    displayOnly: round?.displayOnly ?? false,
    countsForGains: score.competition.countsForGains,
    bowStyleCode: score.bowStyle.code,
    bowStyleName: score.bowStyle.name,
    ageDivisionCode: score.ageDivision.code,
    ageDivisionName: score.ageDivision.name,
    gender,
    classCode: writtenClassCode(score.ageDivision.code, gender, score.bowStyle.code),
    competitionName: score.competition.name,
    score: score.score,
    shotOn: isoDate(score.competition.startsOn),
  };
}

async function loadHistory(keys: ClassKey[]): Promise<HistoricalScore[]> {
  if (keys.length === 0) return [];
  const scores = await getPrisma().score.findMany({
    where: { voidance: { is: null }, OR: keys.map(classWhere) },
    include: scoreInclude,
  });
  return scores.flatMap(toHistory);
}

function classWhere(key: ClassKey) {
  return {
    bowStyleId: key.bowStyleId,
    ageDivisionId: key.ageDivisionId,
    gender: key.gender,
    competition: { roundId: key.roundId },
  };
}

function toHistory(score: ScoreRow): HistoricalScore[] {
  const round = score.competition.round;
  if (!round) return [];
  return [
    {
      id: score.id,
      roundCode: round.code,
      bowStyleCode: score.bowStyle.code,
      ageDivisionCode: score.ageDivision.code,
      gender: asGender(score.gender),
      score: score.score,
      shotOn: isoDate(score.competition.startsOn),
    },
  ];
}

async function loadClassStandings(shots: readonly ArcherScore[]): Promise<RecordStanding[]> {
  const classes = shotClasses(shots);
  if (classes.length === 0) return [];
  return getPrisma().recordStanding.findMany({
    where: {
      displayOnly: false,
      OR: classes.map((item) => ({
        bowCode: item.bowStyleCode,
        ageCode: item.ageDivisionCode,
        gender: item.gender,
      })),
    },
  });
}

function shotClasses(shots: readonly ArcherScore[]): ClassCode[] {
  const classes = new Map<string, ClassCode>();
  for (const shot of shots) {
    if (!trackShot(shot)) continue;
    const key = `${shot.bowStyleCode}\0${shot.ageDivisionCode}\0${shot.gender}`;
    if (classes.has(key)) continue;
    classes.set(key, {
      bowStyleCode: shot.bowStyleCode,
      ageDivisionCode: shot.ageDivisionCode,
      gender: shot.gender,
    });
  }
  return [...classes.values()];
}

function trackShot(shot: ArcherScore): boolean {
  return !shot.displayOnly && shot.countsForGains && shot.awardTrackCode !== "";
}

function withStandingTargets(tracks: ProgressionTrack[], rows: readonly RecordStanding[]): ProgressionTrack[] {
  const standings = rows.map(toClassStanding);
  return tracks.map((track) => ({
    ...track,
    targets: targetsForClass(track, standings),
  }));
}

function toClassStanding(row: RecordStanding): ClassStanding {
  return {
    roundCode: row.roundCode,
    score: row.score,
    awardTrackCode: row.awardTrackCode,
    bowCode: row.bowCode,
    ageCode: row.ageCode,
    gender: row.gender,
  };
}

type ClassCode = {
  bowStyleCode: string;
  ageDivisionCode: string;
  gender: Gender;
};

async function loadHeld(personId: string): Promise<HeldRecord[]> {
  const rows = await getPrisma().recordStanding.findMany({
    where: { personId, displayOnly: false },
  });
  return rows
    .map((row) => ({
      scoreId: row.scoreId,
      roundName: row.roundName,
      classCode: writtenClassCode(row.ageCode, asGender(row.gender), row.bowCode),
      score: row.score,
      shotOn: isoDate(row.effectiveOn),
      competitionName: row.eventName,
    }))
    .sort(byRecord);
}

function toConfirmation(award: {
  ageDivision: { code: string };
  gender: DivisionGender;
  bowStyle: { code: string };
  awardTrack: { code: string };
  level: PinConfirmation["level"];
  status: PinConfirmation["status"];
}): PinConfirmation {
  return {
    classCode: writtenClassCode(award.ageDivision.code, asGender(award.gender), award.bowStyle.code),
    awardTrackCode: award.awardTrack.code,
    level: award.level,
    status: award.status,
  };
}

function asGender(value: DivisionGender): Gender {
  return value;
}

function isoDate(value: Date | null): string | null {
  if (!value) return null;
  return value.toISOString().slice(0, 10);
}

function byShotDesc(left: ClassifiedScore, right: ClassifiedScore): number {
  const byDate = compareShot(left.shotOn, right.shotOn);
  if (byDate !== 0) return byDate;
  return left.competitionName.localeCompare(right.competitionName);
}

function byRecord(left: HeldRecord, right: HeldRecord): number {
  const byDate = compareShot(left.shotOn, right.shotOn);
  if (byDate !== 0) return byDate;
  return right.score - left.score;
}

function compareShot(left: string | null, right: string | null): number {
  if (left === right) return 0;
  if (!left) return 1;
  if (!right) return -1;
  return left < right ? 1 : -1;
}

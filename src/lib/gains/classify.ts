import { awardTracks, genders } from "../reference/catalog.ts";
import { gainsCutoffs, scoreCutoff } from "./cutoffs.ts";
import { progressTargets, type ProgressTarget } from "./targets.ts";

export type Gender = "male" | "female";
export type Band = "bronze" | "silver" | "gold" | "star";
export type StationLevel = "start" | "bronze" | "silver" | "gold" | "hotshot" | "star";
export type PinStatus = "pending" | "issued";

export type HistoricalScore = {
  id: string;
  roundCode: string;
  bowStyleCode: string;
  ageDivisionCode: string;
  gender: Gender;
  score: number;
  shotOn: string | null;
};

export type ArcherScore = HistoricalScore & {
  roundName: string;
  awardTrackCode: string;
  awardTrackName: string;
  displayOnly: boolean;
  countsForGains: boolean;
  bowStyleName: string;
  ageDivisionName: string;
  classCode: string;
  competitionName: string;
};

export type Cutoffs = {
  star: number;
  gold: number;
  silver: number;
  bronze: number;
};

export type ClassifiedScore = ArcherScore & {
  band: Band | null;
  recordScore: number | null;
  recordShotOn: string | null;
  cutoffs: Cutoffs | null;
  explanation: string | null;
};

export type ProgressSlot = {
  filled: boolean;
  score: number | null;
  shotOn: string | null;
  competitionName: string | null;
  scoreId: string | null;
};

export type ProgressStation = {
  level: StationLevel;
  slots: ProgressSlot[];
  confirmation: PinStatus | null;
};

export type ProgressionTrack = {
  classCode: string;
  ageDivisionCode: string;
  ageDivisionName: string;
  gender: Gender;
  bowStyleCode: string;
  bowStyleName: string;
  awardTrackCode: string;
  awardTrackName: string;
  stations: ProgressStation[];
  targets: ProgressTarget[];
};

export type PinConfirmation = {
  classCode: string;
  awardTrackCode: string;
  level: Exclude<StationLevel, "start">;
  status: PinStatus;
};

export type HeldRecord = {
  scoreId: string;
  roundName: string;
  classCode: string;
  score: number;
  shotOn: string | null;
  competitionName: string;
};

const SLOT_COUNTS = {
  bronze: 2,
  silver: 2,
  gold: 2,
  hotshot: 8,
  star: 2,
} as const;

const stationLabels: Record<StationLevel, string> = {
  start: "Start",
  bronze: "Bronze",
  silver: "Silver",
  gold: "Gold",
  hotshot: "Hotshot",
  star: "Star",
};

export function writtenClassCode(
  ageDivisionCode: string,
  gender: Gender,
  bowStyleCode: string,
): string {
  const letter = genders.find((item) => item.value === gender)?.code ?? "";
  return `${ageDivisionCode}${letter}${bowStyleCode}`;
}

export function stationLabel(level: StationLevel): string {
  return stationLabels[level];
}

/** An integer score clears a percentage cutoff when it reaches the whole-score threshold. */
export function clearsCutoff(score: number, record: number, percent: number): boolean {
  return score >= scoreCutoff(record, percent);
}

export function cutoffsFor(record: number): Cutoffs {
  return gainsCutoffs(record);
}

export function bandFor(score: number, record: number): Band | null {
  const cutoffs = cutoffsFor(record);
  if (score >= cutoffs.star) return "star";
  if (score >= cutoffs.gold) return "gold";
  if (score >= cutoffs.silver) return "silver";
  if (score >= cutoffs.bronze) return "bronze";
  return null;
}

/**
 * The record in force is the best dated score for that round and class on or
 * before the day. A later equal score does not replace it. An undated score
 * cannot set a cutoff.
 */
export function recordInForce(
  shotOn: string | null,
  match: Pick<HistoricalScore, "roundCode" | "bowStyleCode" | "ageDivisionCode" | "gender">,
  history: readonly HistoricalScore[],
): HistoricalScore | null {
  if (!shotOn) return null;

  const candidates = history
    .filter(
      (candidate) =>
        candidate.shotOn !== null &&
        candidate.shotOn <= shotOn &&
        candidate.roundCode === match.roundCode &&
        candidate.bowStyleCode === match.bowStyleCode &&
        candidate.ageDivisionCode === match.ageDivisionCode &&
        candidate.gender === match.gender,
    )
    .sort((left, right) => {
      if (left.shotOn !== right.shotOn) {
        return left.shotOn! < right.shotOn! ? -1 : 1;
      }
      if (left.id === right.id) return 0;
      return left.id < right.id ? -1 : 1;
    });

  let holder: HistoricalScore | null = null;
  for (const candidate of candidates) {
    if (!holder || candidate.score > holder.score) {
      holder = candidate;
    }
  }
  return holder;
}

export function classifyScore(
  score: ArcherScore,
  history: readonly HistoricalScore[],
): ClassifiedScore {
  const unmarked = {
    ...score,
    band: null,
    recordScore: null,
    recordShotOn: null,
    cutoffs: null,
  };

  if (score.displayOnly) {
    return {
      ...unmarked,
      explanation: "This round is display-only and does not earn a band.",
    };
  }
  if (!score.shotOn) {
    return {
      ...unmarked,
      explanation: "This competition has no date, so there is no record to measure it against.",
    };
  }

  const record = recordInForce(score.shotOn, score, history);
  if (!record || record.shotOn === null) {
    return {
      ...unmarked,
      explanation: "No record for this round and class on this date.",
    };
  }

  const band = bandFor(score.score, record.score);
  return {
    ...score,
    band,
    recordScore: record.score,
    recordShotOn: record.shotOn,
    cutoffs: cutoffsFor(record.score),
    explanation: band ? null : "Below bronze. The score does not clear 50% of the record.",
  };
}

export function classifyScores(
  scores: readonly ArcherScore[],
  history: readonly HistoricalScore[],
): ClassifiedScore[] {
  return scores.map((score) => classifyScore(score, history));
}

export function buildTracks(scores: readonly ClassifiedScore[]): ProgressionTrack[] {
  const groups = new Map<string, ClassifiedScore[]>();
  for (const score of scores) {
    if (!countsOnTrack(score)) continue;
    const key = `${score.classCode}\0${score.awardTrackCode}`;
    const group = groups.get(key);
    if (group) group.push(score);
    else groups.set(key, [score]);
  }

  const classShotOn = latestShotByClass(groups);
  const trackOrder = new Map<string, number>(awardTracks.map((track, index) => [track.code, index]));
  const tracks = [...groups.values()].map((group) => {
    const sample = group[0];
    return {
      classCode: sample.classCode,
      ageDivisionCode: sample.ageDivisionCode,
      ageDivisionName: sample.ageDivisionName,
      gender: sample.gender,
      bowStyleCode: sample.bowStyleCode,
      bowStyleName: sample.bowStyleName,
      awardTrackCode: sample.awardTrackCode,
      awardTrackName: sample.awardTrackName,
      stations: fillStations(group),
      targets: progressTargets(sample.awardTrackCode, []),
    };
  });

  tracks.sort((left, right) => compareClassTracks(left, right, classShotOn, trackOrder));
  return tracks;
}

export function applyPinConfirmations(
  tracks: readonly ProgressionTrack[],
  confirmations: readonly PinConfirmation[],
): ProgressionTrack[] {
  return tracks.map((track) => ({
    ...track,
    stations: track.stations.map((station) => {
      if (station.level === "start") return station;
      const match = confirmations.find(
        (pin) =>
          pin.classCode === track.classCode &&
          pin.awardTrackCode === track.awardTrackCode &&
          pin.level === station.level,
      );
      if (!match) return station;
      return { ...station, confirmation: match.status };
    }),
  }));
}

export function nextRequirement(track: ProgressionTrack): string {
  let furthest = -1;
  track.stations.forEach((station, index) => {
    if (station.level === "start") return;
    if (station.slots.some((slot) => slot.filled) || station.confirmation) furthest = index;
  });

  for (const station of track.stations.slice(furthest === -1 ? 1 : furthest)) {
    if (station.level === "start") continue;
    const remaining = station.slots.filter((slot) => !slot.filled).length;
    if (remaining === 0) continue;
    const label = stationLabel(station.level);
    return remaining === 1 ? `Next: 1 more ${label} score` : `Next: ${remaining} more ${label} scores`;
  }
  return "Star complete";
}

function fillStations(scores: readonly ClassifiedScore[]): ProgressStation[] {
  const bronze = emptySlots(SLOT_COUNTS.bronze);
  const silver = emptySlots(SLOT_COUNTS.silver);
  const gold = emptySlots(SLOT_COUNTS.gold);
  const hotshot = emptySlots(SLOT_COUNTS.hotshot);
  const star = emptySlots(SLOT_COUNTS.star);
  const ordered = [...scores].sort(compareShot);

  for (const score of ordered) {
    if (score.band === "bronze") place(bronze, score);
    else if (score.band === "silver") place(silver, score);
    else if (score.band === "gold") {
      place(gold, score);
      place(hotshot, score);
    } else if (score.band === "star") {
      // A 90% score counts as Gold toward the Gold pin and Hotshot until Hotshot is complete.
      const hotshotOpen = hotshot.some((slot) => !slot.filled);
      if (hotshotOpen) {
        place(gold, score);
        place(hotshot, score);
      } else {
        place(star, score);
      }
    }
  }

  return [
    { level: "start", slots: [], confirmation: null },
    { level: "bronze", slots: bronze, confirmation: null },
    { level: "silver", slots: silver, confirmation: null },
    { level: "gold", slots: gold, confirmation: null },
    { level: "hotshot", slots: hotshot, confirmation: null },
    { level: "star", slots: star, confirmation: null },
  ];
}

function emptySlots(count: number): ProgressSlot[] {
  return Array.from({ length: count }, () => ({
    filled: false,
    score: null,
    shotOn: null,
    competitionName: null,
    scoreId: null,
  }));
}

function place(slots: ProgressSlot[], score: ClassifiedScore): void {
  const index = slots.findIndex((slot) => !slot.filled);
  if (index === -1) return;
  slots[index] = {
    filled: true,
    score: score.score,
    shotOn: score.shotOn,
    competitionName: score.competitionName,
    scoreId: score.id,
  };
}

function countsOnTrack(score: ClassifiedScore): boolean {
  return !score.displayOnly && score.countsForGains && score.awardTrackCode !== "";
}

function latestShotByClass(groups: ReadonlyMap<string, ClassifiedScore[]>): Map<string, string | null> {
  const latest = new Map<string, string | null>();
  for (const scores of groups.values()) {
    const classCode = scores[0].classCode;
    latest.set(classCode, newerShotOn(latest.get(classCode) ?? null, latestShotOn(scores)));
  }
  return latest;
}

function latestShotOn(scores: readonly ClassifiedScore[]): string | null {
  const dated = scores.filter((score) => score.shotOn !== null);
  const newest = dated.sort(compareShot).at(-1);
  return newest ? newest.shotOn : null;
}

function newerShotOn(left: string | null, right: string | null): string | null {
  if (!left) return right;
  if (!right) return left;
  return compareClassDate(left, right) <= 0 ? left : right;
}

function compareClassTracks(
  left: ProgressionTrack,
  right: ProgressionTrack,
  classShotOn: ReadonlyMap<string, string | null>,
  trackOrder: ReadonlyMap<string, number>,
): number {
  const byDate = compareClassDate(shotOnFor(classShotOn, left.classCode), shotOnFor(classShotOn, right.classCode));
  if (byDate !== 0) return byDate;
  const byClass = left.classCode.localeCompare(right.classCode);
  if (byClass !== 0) return byClass;
  return catalogueRank(trackOrder, left.awardTrackCode) - catalogueRank(trackOrder, right.awardTrackCode);
}

function shotOnFor(classShotOn: ReadonlyMap<string, string | null>, classCode: string): string | null {
  return classShotOn.get(classCode) ?? null;
}

function catalogueRank(trackOrder: ReadonlyMap<string, number>, code: string): number {
  return trackOrder.get(code) ?? 99;
}

function compareClassDate(left: string | null, right: string | null): number {
  if (!left || !right) return missingDateOrder(left, right);
  return compareShotDate(right, left);
}

function missingDateOrder(left: string | null, right: string | null): number {
  if (left === right) return 0;
  if (!left) return 1;
  return -1;
}

function compareShot(left: OrderedShot, right: OrderedShot): number {
  const byDate = compareShotDate(left.shotOn, right.shotOn);
  if (byDate !== 0) return byDate;
  if (left.id === right.id) return 0;
  return left.id < right.id ? -1 : 1;
}

function compareShotDate(left: string | null, right: string | null): number {
  if (left === right) return 0;
  if (!left) return 1;
  if (!right) return -1;
  return left < right ? -1 : 1;
}

type OrderedShot = {
  id: string;
  shotOn: string | null;
};

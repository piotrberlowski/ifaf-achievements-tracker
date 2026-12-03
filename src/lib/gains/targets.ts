import { rounds } from "../reference/catalog.ts";
import { gainsCutoffs } from "./cutoffs.ts";

export type StandingScore = {
  roundCode: string;
  score: number;
};

export type ClassStanding = StandingScore & {
  awardTrackCode: string;
  bowCode: string;
  ageCode: string;
  gender: "male" | "female";
};

export type ProgressTarget = {
  roundCode: string;
  roundName: string;
  bronze: number | null;
  silver: number | null;
  gold: number | null;
  star: number | null;
};

export type TargetLevel = "bronze" | "silver" | "gold" | "hotshot" | "star";

type TrackClass = {
  awardTrackCode: string;
  bowStyleCode: string;
  ageDivisionCode: string;
  gender: "male" | "female";
};

export function targetsForClass(track: TrackClass, standings: readonly ClassStanding[]): ProgressTarget[] {
  return progressTargets(
    track.awardTrackCode,
    standings.filter((item) => sameClass(track, item)),
  );
}

export function progressTargets(
  awardTrackCode: string,
  standings: readonly StandingScore[],
): ProgressTarget[] {
  return rounds.filter((round) => currentRound(awardTrackCode, round)).map((round) => targetFor(round, standings));
}

/** Hotshot clears at the Gold cutoff. A round with no standing record has no number. */
export function stationTargetScore(level: TargetLevel, target: ProgressTarget): number | null {
  if (level === "hotshot") return target.gold;
  return target[level];
}

function currentRound(
  awardTrackCode: string,
  round: { awardTrackCode: string; displayOnly: boolean },
): boolean {
  return round.awardTrackCode === awardTrackCode && !round.displayOnly;
}

function targetFor(
  round: { code: string; name: string },
  standings: readonly StandingScore[],
): ProgressTarget {
  const standing = standings.find((item) => item.roundCode === round.code);
  if (!standing) return unnamedScore(round);
  const cutoffs = gainsCutoffs(standing.score);
  return {
    roundCode: round.code,
    roundName: round.name,
    bronze: cutoffs.bronze,
    silver: cutoffs.silver,
    gold: cutoffs.gold,
    star: cutoffs.star,
  };
}

function unnamedScore(round: { code: string; name: string }): ProgressTarget {
  return {
    roundCode: round.code,
    roundName: round.name,
    bronze: null,
    silver: null,
    gold: null,
    star: null,
  };
}

function sameClass(track: TrackClass, item: ClassStanding): boolean {
  return (
    item.awardTrackCode === track.awardTrackCode &&
    item.bowCode === track.bowStyleCode &&
    item.ageCode === track.ageDivisionCode &&
    item.gender === track.gender
  );
}

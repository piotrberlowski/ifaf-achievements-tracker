import { rounds } from "../reference/catalog.ts";
import { roundCodeFromLabel } from "./labels.ts";

const LOOSE_ROUNDS = [
  { pattern: /flint/i, code: "FLINT" },
  { pattern: /indoor/i, code: "INDOOR" },
  { pattern: /unmarked|\buar\b/i, code: "UAR" },
  { pattern: /hunting/i, code: "3D_HUNT" },
  { pattern: /3[\s-]*d|standard/i, code: "3D_STD" },
  { pattern: /big game|\bsbg\b/i, code: "SBG" },
  { pattern: /marked animal|\bmar\b/i, code: "MAR" },
  { pattern: /expert/i, code: "EXPERT" },
  { pattern: /international/i, code: "INTL" },
  { pattern: /hunter/i, code: "HUNTER" },
  { pattern: /field/i, code: "FIELD" },
];

export function shootRoundCode(value: string): string {
  const text = value.trim();
  if (!text) return "Unknown round";
  return roundCodeFromLabel(text) ?? exactRound(text) ?? looseRound(text) ?? text;
}

function exactRound(value: string): string | null {
  const code = value.trim().toUpperCase();
  return rounds.some((round) => round.code === code) ? code : null;
}

function looseRound(value: string): string | null {
  return LOOSE_ROUNDS.find((item) => item.pattern.test(value))?.code ?? null;
}

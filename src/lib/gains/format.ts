import type { Band } from "./classify.ts";

export function formatShotDate(shotOn: string | null): string {
  if (!shotOn) return "Date unknown";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(shotOn);
  if (!match) return shotOn;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat("en-IE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatBand(band: Band | null): string {
  if (!band) return "None";
  return band.charAt(0).toUpperCase() + band.slice(1);
}

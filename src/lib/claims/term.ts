const DUBLIN = "Europe/Dublin";

export function dublinToday(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: DUBLIN,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function latestLastDay(today: string): string {
  return shiftCalendar(today, 1, 1);
}

export function realCalendarDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, date] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, date));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === date;
}

export function archerLastDayError(today: string, chosen: string): string | null {
  if (!chosen) return "Choose a membership renewal date.";
  if (!realCalendarDay(chosen)) return "Choose a real renewal date.";
  if (chosen < today) return "Choose today or a later day.";
  const latest = latestLastDay(today);
  if (chosen > latest) return `The latest renewal date is ${latest}.`;
  return null;
}

export function reviewerLastDayError(chosen: string): string | null {
  if (!realCalendarDay(chosen)) return "Choose a real last day.";
  return null;
}

export function inForce(validUntil: string, today: string): boolean {
  return validUntil >= today;
}

function shiftCalendar(day: string, years: number, days: number): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year + years, month - 1, date + days)).toISOString().slice(0, 10);
}

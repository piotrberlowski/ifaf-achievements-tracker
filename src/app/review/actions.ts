"use server";

import { parseCalendarDate } from "@/lib/import/dates";
import { submittedMembershipNumber } from "@/lib/import/membership";
import { parseResultsFile } from "@/lib/import/results-file";
import { getSession, holdsPermission } from "@/lib/session";
import {
  createManualSubmission,
  readManualSubmission,
  resolveRound,
  updatePendingHeader,
  updatePendingLines,
  type ReviewEntry,
} from "@/lib/submissions";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function uploadResults(formData: FormData) {
  if (!(await canReview())) throw new Error("You cannot review results.");
  const parsed = await readUpload(formData.get("file"));
  if (!parsed.ok) redirect(noticePath("/review", parsed.message));
  const created = await createManualSubmission(parsed.source, parsed.draft);
  revalidatePath("/review");
  redirect(noticePath(`/review/${created.id}`, "Results uploaded. They are not published."));
}

export async function saveHeader(formData: FormData) {
  if (!(await canReview())) throw new Error("You cannot review results.");
  const submissionId = String(formData.get("submissionId") ?? "");
  const result = await applyHeader(submissionId, formData);
  revalidatePath("/review");
  revalidatePath(`/review/${submissionId}`);
  redirect(noticePath(`/review/${submissionId}`, result.ok ? "Tournament saved." : result.message));
}

export async function saveLines(formData: FormData) {
  if (!(await canReview())) throw new Error("You cannot review results.");
  const submissionId = String(formData.get("submissionId") ?? "");
  const result = await applyLines(submissionId, formData);
  revalidatePath(`/review/${submissionId}`);
  redirect(noticePath(`/review/${submissionId}`, result.ok ? "Lines saved." : result.message));
}

async function canReview(): Promise<boolean> {
  const session = await getSession();
  if (!session) return false;
  return holdsPermission("submissions.approve");
}

async function readUpload(value: FormDataEntryValue | null) {
  if (!(value instanceof File) || value.size === 0) {
    return { ok: false as const, message: "Choose a results file." };
  }
  const bytes = Buffer.from(await value.arrayBuffer());
  return parseResultsFile(value.name, bytes);
}

async function applyHeader(submissionId: string, formData: FormData) {
  const current = await readManualSubmission(submissionId);
  if (!current) return { ok: false as const, message: "This submission is not available." };
  const fields = headerFields(formData);
  if (!fields.ok) return fields;
  const round = await resolveRound(current.roundCode, fields.round);
  if (!round) return { ok: false as const, message: "Choose a round." };
  return updatePendingHeader({
    submissionId,
    name: fields.name,
    startsOn: fields.startsOn,
    roundCode: round.roundCode,
    roundId: round.roundId,
    club: fields.club,
  });
}

function headerFields(formData: FormData) {
  const name = field(formData, "name");
  if (!name) return { ok: false as const, message: "Enter a tournament name." };
  const dated = headerDate(field(formData, "date"));
  if (!dated.ok) return dated;
  return { ok: true as const, name, round: field(formData, "round"), startsOn: dated.startsOn, club: field(formData, "club") || null };
}

function field(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

function headerDate(value: string): { ok: true; startsOn: Date | null } | { ok: false; message: string } {
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, startsOn: null };
  const startsOn = parseCalendarDate(trimmed);
  if (!startsOn) return { ok: false, message: "Enter a real date." };
  return { ok: true, startsOn };
}

async function applyLines(submissionId: string, formData: FormData) {
  const current = await readManualSubmission(submissionId);
  if (!current) return { ok: false as const, message: "This submission is not available." };
  return updatePendingLines(submissionId, current.entries.map((entry) => lineEdit(entry, formData)));
}

function lineEdit(entry: ReviewEntry, formData: FormData) {
  return {
    id: entry.id,
    membershipNumber: submittedMembershipNumber(String(formData.get(`membership-${entry.id}`) ?? "")),
    archerName: String(formData.get(`name-${entry.id}`) ?? "").trim(),
  };
}

function noticePath(path: string, message: string): string {
  return `${path}?notice=${encodeURIComponent(message)}`;
}

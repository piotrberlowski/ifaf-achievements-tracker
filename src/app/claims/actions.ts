"use server";

import { reviewerLastDayError, dublinToday } from "@/lib/claims/term";
import {
  approveMembershipClaim,
  rejectMembershipClaim,
  saveClaimLastDay,
} from "@/lib/membership-claims";
import { getSession, holdsPermission } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function reviewClaim(formData: FormData) {
  const session = await getSession();
  if (!session || !(await holdsPermission("claims.approve"))) {
    throw new Error("You cannot review claims.");
  }
  const result = await runReview(session.user.id, String(formData.get("intent") ?? ""), formData);
  revalidatePath("/claims");
  revalidatePath("/me");
  redirect(result.ok ? "/claims" : `/claims?notice=${encodeURIComponent(result.message)}`);
}

async function runReview(reviewerId: string, intent: string, formData: FormData) {
  const claimId = String(formData.get("claimId") ?? "");
  if (intent === "reject") return rejectMembershipClaim({ claimId, reviewerId });
  const chosen = String(formData.get("validUntil") ?? "");
  const dateError = reviewerLastDayError(chosen);
  if (dateError) return { ok: false as const, message: dateError };
  if (intent === "save") {
    return saveClaimLastDay({ claimId, validUntil: chosen, today: dublinToday(new Date()) });
  }
  if (intent === "approve") {
    return approveMembershipClaim({
      claimId,
      validUntil: chosen,
      today: dublinToday(new Date()),
      reviewerId,
    });
  }
  return { ok: false as const, message: "Choose approve, reject, or save last day." };
}

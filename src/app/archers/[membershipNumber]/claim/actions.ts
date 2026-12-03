"use server";

import { removeProof, storeProof } from "@/lib/claim-proof";
import { hasPending, claimFormBlock } from "@/lib/claims/offer";
import { proofImageError, storedMediaType } from "@/lib/claims/proof-image";
import { archerLastDayError, dublinToday } from "@/lib/claims/term";
import { claimsForUser, replaceOrCreateClaim } from "@/lib/membership-claims";
import { getSession } from "@/lib/session";
import { revalidatePath } from "next/cache";

type ClaimFormState = { message: string };

export async function submitClaim(
  membershipNumber: string,
  _previous: ClaimFormState,
  formData: FormData,
): Promise<ClaimFormState> {
  const session = await getSession();
  if (!session) return { message: "Sign in to submit this claim." };
  const today = dublinToday(new Date());
  const dateError = archerLastDayError(today, String(formData.get("validUntil") ?? ""));
  if (dateError) return { message: dateError };
  const image = await readProofFile(formData);
  if (image.message) return { message: image.message };
  const claims = await claimsForUser(session.user.id);
  const blocked = claimFormBlock(claims, today);
  if (blocked) return { message: blocked };
  return storeClaim({
    userId: session.user.id,
    membershipNumber,
    validUntil: String(formData.get("validUntil")),
    today,
    bytes: image.bytes,
    mediaType: image.mediaType,
    replacing: hasPending(claims),
  });
}

async function storeClaim(input: {
  userId: string;
  membershipNumber: string;
  validUntil: string;
  today: string;
  bytes: Uint8Array;
  mediaType: string;
  replacing: boolean;
}): Promise<ClaimFormState> {
  let proofPath: string;
  try {
    proofPath = await storeProof(`${input.userId}-${input.membershipNumber}`, input.bytes, input.mediaType);
  } catch (error) {
    console.error("The proof image could not be stored.", error);
    return { message: "The membership card image could not be stored." };
  }
  const saved = await replaceOrCreateClaim({
    userId: input.userId,
    membershipNumber: input.membershipNumber,
    validUntil: input.validUntil,
    proofPath,
    today: input.today,
  });
  if (!saved.ok) {
    await discardProof(proofPath);
    return { message: saved.message };
  }
  if (saved.previousProofPath) await discardProof(saved.previousProofPath);
  revalidatePath("/me");
  revalidatePath("/claims");
  revalidatePath(`/archers/${input.membershipNumber}`);
  const replaced = input.replacing ? " The previous pending claim and its image were replaced." : "";
  return { message: `Your claim is waiting for review.${replaced}` };
}

async function readProofFile(
  formData: FormData,
): Promise<{ message: string; bytes: Uint8Array; mediaType: string }> {
  const file = formData.get("proof");
  if (!(file instanceof File) || file.size === 0) {
    return { message: "Choose a photo or a screenshot of your membership card.", bytes: new Uint8Array(), mediaType: "" };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const message = proofImageError(bytes, file.type);
  const mediaType = storedMediaType(file.type);
  if (message || !mediaType) {
    return { message: message ?? "Use a JPEG, PNG, or WebP image.", bytes, mediaType: "" };
  }
  return { message: "", bytes, mediaType };
}

async function discardProof(pathname: string) {
  try {
    await removeProof(pathname);
  } catch (error) {
    console.error("The replaced proof could not be deleted.", error);
  }
}

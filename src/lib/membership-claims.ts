import type { Prisma } from "@prisma/client";
import { secondInForceError, type ClaimSnapshot } from "@/lib/claims/offer";
import { QUEUE_PAGE_SIZE, type ReviewQueue } from "@/lib/claims/queue";
import { getPrisma } from "@/lib/prisma";

export type ReviewClaim = ClaimSnapshot & {
  id: string;
  userId: string;
  proofPath: string | null;
  rejectionReason: string | null;
  claimantName: string;
  claimantEmail: string;
  updatedAt: Date;
};

export type Refusal = {
  membershipNumber: string;
  reason: string | null;
};

export type ReviewPage = {
  claims: ReviewClaim[];
  total: number;
};

type SaveResult = { ok: true; previousProofPath: string | null } | { ok: false; message: string };
type ReviewResult = { ok: true } | { ok: false; message: string };

export async function claimsForUser(userId: string): Promise<ClaimSnapshot[]> {
  const rows = await getPrisma().membershipClaim.findMany({ where: { userId } });
  return rows.map((row) => ({
    membershipNumber: row.membershipNumber,
    status: row.status,
    validUntil: isoDate(row.validUntil),
  }));
}

export async function claimsForReview(queue: ReviewQueue): Promise<ReviewPage> {
  const where = reviewWhere(queue);
  const [total, rows] = await Promise.all([
    getPrisma().membershipClaim.count({ where }),
    getPrisma().membershipClaim.findMany({
      where,
      include: { user: { select: { name: true, email: true } } },
      orderBy: { updatedAt: "desc" },
      skip: (queue.page - 1) * QUEUE_PAGE_SIZE,
      take: QUEUE_PAGE_SIZE,
    }),
  ]);
  return { total, claims: rows.map(toReviewClaim) };
}

export async function latestRefusal(userId: string): Promise<Refusal | null> {
  const latest = await getPrisma().membershipClaim.findFirst({
    where: { userId },
    orderBy: { updatedAt: "desc" },
  });
  if (!latest || latest.status !== "rejected") return null;
  return { membershipNumber: latest.membershipNumber, reason: latest.rejectionReason };
}

export async function refusalForMembership(userId: string, membershipNumber: string): Promise<Refusal | null> {
  const row = await getPrisma().membershipClaim.findFirst({
    where: { userId, membershipNumber, status: "rejected" },
    orderBy: { updatedAt: "desc" },
  });
  if (!row) return null;
  return { membershipNumber: row.membershipNumber, reason: row.rejectionReason };
}

export async function claimAccess(id: string): Promise<{ userId: string; proofPath: string | null } | null> {
  return getPrisma().membershipClaim.findUnique({
    where: { id },
    select: { userId: true, proofPath: true },
  });
}

export async function replaceOrCreateClaim(input: {
  userId: string;
  membershipNumber: string;
  validUntil: string;
  proofPath: string;
  today: string;
}): Promise<SaveResult> {
  return getPrisma().$transaction(async (tx) => {
    const blocking = await tx.membershipClaim.findFirst({
      where: { userId: input.userId, status: "approved", validUntil: { gte: day(input.today) } },
    });
    if (blocking) return { ok: false, message: "This account already has a claim in force." };
    const person = await tx.person.findUnique({
      where: { membershipNumber: input.membershipNumber },
      select: { id: true },
    });
    const pending = await tx.membershipClaim.findFirst({
      where: { userId: input.userId, status: "pending" },
    });
    const data = {
      membershipNumber: input.membershipNumber,
      validUntil: day(input.validUntil),
      proofPath: input.proofPath,
      personId: person?.id ?? null,
    };
    if (!pending) {
      await tx.membershipClaim.create({ data: { ...data, userId: input.userId, status: "pending" } });
      return { ok: true, previousProofPath: null };
    }
    await tx.membershipClaim.update({ where: { id: pending.id }, data });
    return { ok: true, previousProofPath: pending.proofPath };
  });
}

export async function saveClaimLastDay(input: {
  claimId: string;
  validUntil: string;
  today: string;
}): Promise<ReviewResult> {
  return getPrisma().$transaction(async (tx) => {
    const claim = await tx.membershipClaim.findUnique({ where: { id: input.claimId } });
    if (!claim) return { ok: false, message: "This claim was not found." };
    if (claim.status === "rejected") return { ok: false, message: "A rejected claim keeps its last day." };
    const conflict =
      claim.status === "approved" ? await keptInForce(tx, claim, input.validUntil, input.today) : null;
    if (conflict) return { ok: false, message: conflict };
    await tx.membershipClaim.update({
      where: { id: claim.id },
      data: { validUntil: day(input.validUntil) },
    });
    return { ok: true };
  });
}

export async function approveMembershipClaim(input: {
  claimId: string;
  validUntil: string;
  today: string;
  reviewerId: string;
}): Promise<ReviewResult> {
  return getPrisma().$transaction(async (tx) => {
    const claim = await tx.membershipClaim.findUnique({ where: { id: input.claimId } });
    if (!claim || claim.status !== "pending") return { ok: false, message: "This claim is not pending." };
    const conflict = await keptInForce(tx, claim, input.validUntil, input.today);
    if (conflict) return { ok: false, message: conflict };
    const person = await tx.person.findUnique({
      where: { membershipNumber: claim.membershipNumber },
      select: { id: true },
    });
    await tx.membershipClaim.update({
      where: { id: claim.id },
      data: {
        status: "approved",
        validUntil: day(input.validUntil),
        reviewedById: input.reviewerId,
        reviewedAt: new Date(),
        personId: person?.id ?? claim.personId,
      },
    });
    return { ok: true };
  });
}

export async function rejectMembershipClaim(input: {
  claimId: string;
  reviewerId: string;
  reason: string;
}): Promise<ReviewResult> {
  const claim = await getPrisma().membershipClaim.findUnique({ where: { id: input.claimId } });
  if (!claim || claim.status !== "pending") return { ok: false, message: "This claim is not pending." };
  await getPrisma().membershipClaim.update({
    where: { id: claim.id },
    data: {
      status: "rejected",
      rejectionReason: input.reason,
      reviewedById: input.reviewerId,
      reviewedAt: new Date(),
    },
  });
  return { ok: true };
}

function reviewWhere(queue: ReviewQueue): Prisma.MembershipClaimWhereInput {
  const q = queue.q;
  return {
    status: queue.status,
    ...(q
      ? {
          OR: [
            { membershipNumber: { contains: q, mode: "insensitive" } },
            { user: { name: { contains: q, mode: "insensitive" } } },
            { user: { email: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
}

type ReviewRow = Prisma.MembershipClaimGetPayload<{
  include: { user: { select: { name: true; email: true } } };
}>;

function toReviewClaim(row: ReviewRow): ReviewClaim {
  return {
    id: row.id,
    userId: row.userId,
    membershipNumber: row.membershipNumber,
    status: row.status,
    validUntil: isoDate(row.validUntil),
    proofPath: row.proofPath,
    rejectionReason: row.rejectionReason,
    claimantName: row.user.name,
    claimantEmail: row.user.email,
    updatedAt: row.updatedAt,
  };
}

async function keptInForce(
  tx: Prisma.TransactionClient,
  claim: { id: string; userId: string; membershipNumber: string },
  validUntil: string,
  today: string,
): Promise<string | null> {
  if (validUntil < today) return null;
  const sameNumber = await approvedInForce(tx, claim.id, today, { membershipNumber: claim.membershipNumber });
  if (sameNumber) return secondInForceError(claim, sameNumber);
  const sameAccount = await approvedInForce(tx, claim.id, today, { userId: claim.userId });
  return secondInForceError(claim, sameAccount);
}

function approvedInForce(
  tx: Prisma.TransactionClient,
  claimId: string,
  today: string,
  match: { membershipNumber: string } | { userId: string },
) {
  return tx.membershipClaim.findFirst({
    where: { id: { not: claimId }, status: "approved", validUntil: { gte: day(today) }, ...match },
    select: { userId: true, membershipNumber: true },
  });
}

function day(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function isoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

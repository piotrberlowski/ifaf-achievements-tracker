export type ClaimSnapshot = {
  membershipNumber: string;
  status: "pending" | "approved" | "rejected";
  validUntil: string;
};

export type ClaimOffer = "sign-in" | "this-is-me" | "renew" | "none";

export type AccountView = "empty" | "scorecard" | "renewal";

export function claimOffer(
  signedIn: boolean,
  membershipNumber: string,
  today: string,
  claims: ClaimSnapshot[],
): ClaimOffer {
  if (!signedIn) return "sign-in";
  if (accountInForce(claims, today)) return "none";
  if (expiredForNumber(claims, membershipNumber, today)) return "renew";
  return "this-is-me";
}

export function accountInForce(claims: ClaimSnapshot[], today: string): ClaimSnapshot | null {
  return claims.find((claim) => claim.status === "approved" && claim.validUntil >= today) ?? null;
}

export function chosenApproved(claims: ClaimSnapshot[], today: string): ClaimSnapshot | null {
  const approved = claims.filter((claim) => claim.status === "approved");
  return accountInForce(approved, today) ?? latest(approved);
}

export function accountView(claim: ClaimSnapshot | null, today: string): AccountView {
  if (!claim) return "empty";
  if (claim.validUntil >= today) return "scorecard";
  return "renewal";
}

export function hasPending(claims: ClaimSnapshot[]): boolean {
  return pendingClaim(claims) !== null;
}

export function pendingClaim(claims: ClaimSnapshot[]): ClaimSnapshot | null {
  return claims.find((claim) => claim.status === "pending") ?? null;
}

export function pendingForNumber(claims: ClaimSnapshot[], membershipNumber: string): boolean {
  return claims.some((claim) => claim.status === "pending" && claim.membershipNumber === membershipNumber);
}

export function claimFormBlock(claims: ClaimSnapshot[], today: string): string | null {
  const current = accountInForce(claims, today);
  if (!current) return null;
  return `This account already has a claim in force through ${current.validUntil}. The form opens again the day after that renewal date.`;
}

export function secondInForceError(
  candidate: { userId: string; membershipNumber: string },
  existing: { userId: string; membershipNumber: string } | null,
): string | null {
  if (!existing) return null;
  if (existing.membershipNumber === candidate.membershipNumber) {
    return "Another claim for this membership is still in force.";
  }
  if (existing.userId === candidate.userId) return "This account already has a claim in force.";
  return null;
}

export function claimStatusLabel(status: ClaimSnapshot["status"], validUntil: string, today: string): string {
  if (status === "pending") return "Pending";
  if (status === "rejected") return "Rejected";
  if (validUntil < today) return "Approved, ended";
  return "Approved";
}

function expiredForNumber(claims: ClaimSnapshot[], membershipNumber: string, today: string): boolean {
  return claims.some(
    (claim) => claim.status === "approved" && claim.membershipNumber === membershipNumber && claim.validUntil < today,
  );
}

function latest(claims: ClaimSnapshot[]): ClaimSnapshot | null {
  return claims.reduce<ClaimSnapshot | null>((best, claim) => {
    if (!best || claim.validUntil > best.validUntil) return claim;
    return best;
  }, null);
}

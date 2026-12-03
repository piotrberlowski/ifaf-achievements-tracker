import { claimOffer } from "@/lib/claims/offer";
import { dublinToday } from "@/lib/claims/term";
import { claimsForUser } from "@/lib/membership-claims";
import { getSession } from "@/lib/session";
import Link from "next/link";

export async function ClaimControl({ membershipNumber }: { membershipNumber: string }) {
  const session = await getSession();
  const claims = session ? await claimsForUser(session.user.id) : [];
  const offer = claimOffer(Boolean(session), membershipNumber, dublinToday(new Date()), claims);
  if (offer === "none") return null;
  const href =
    offer === "sign-in"
      ? `/login?callbackUrl=${encodeURIComponent(`/archers/${membershipNumber}/claim`)}`
      : `/archers/${membershipNumber}/claim`;
  return (
    <Link className="btn btn-accent" href={href}>
      {offer === "renew" ? "Proof of Renewal" : "This is Me"}
    </Link>
  );
}

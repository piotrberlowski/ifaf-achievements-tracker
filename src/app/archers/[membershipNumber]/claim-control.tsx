import { claimOffer, pendingForNumber } from "@/lib/claims/offer";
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
  const pending = pendingForNumber(claims, membershipNumber);
  return (
    <div className="flex flex-col items-start gap-3">
      {pending ? <p>Your claim for this membership is pending review.</p> : null}
      <Link className="btn btn-accent" href={href}>
        {offer === "renew" ? "Proof of Renewal" : "This is Me"}
      </Link>
    </div>
  );
}

import { ArcherHero, ArcherPage } from "@/components/ArcherPage";
import { claimFormBlock, hasPending, pendingForNumber } from "@/lib/claims/offer";
import { dublinToday, latestLastDay } from "@/lib/claims/term";
import { claimsForUser, refusalForMembership } from "@/lib/membership-claims";
import { getSession } from "@/lib/session";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ClaimForm } from "./claim-form";

type ClaimRouteProps = {
  params: Promise<{ membershipNumber: string }>;
};

export async function generateMetadata({ params }: ClaimRouteProps): Promise<Metadata> {
  const membershipNumber = cleanNumber(await params);
  return {
    title: `Claim ${membershipNumber}`,
    description: `Provide a photo or a screenshot of your active IFAF membership card and set the renewal date for membership ${membershipNumber}.`,
  };
}

export default async function ClaimPage({ params }: ClaimRouteProps) {
  const membershipNumber = cleanNumber(await params);
  const session = await getSession();
  if (!session) redirect(`/login?callbackUrl=${encodeURIComponent(`/archers/${membershipNumber}/claim`)}`);
  const today = dublinToday(new Date());
  const claims = await claimsForUser(session.user.id);
  const blocked = claimFormBlock(claims, today);
  const refusal = await refusalForMembership(session.user.id, membershipNumber);
  return (
    <ArcherPage>
      <Link className="link inline-flex items-center gap-2 self-start" href={`/archers/${membershipNumber}`}>
        Back to the public page
      </Link>
      <ArcherHero
        detail={
          <>
            Please provide a photo or a screenshot of your <strong>active</strong> IFAF membership card and set
            the membership renewal date.
          </>
        }
        eyebrow="Membership claim"
        title={`Claim ${membershipNumber}`}
      />
      {refusal ? (
        <p>
          Membership {refusal.membershipNumber} was refused. {refusal.reason ?? "No reason was recorded."}
        </p>
      ) : null}
      {pendingForNumber(claims, membershipNumber) ? <p>This claim is pending review.</p> : null}
      {blocked ? (
        <p>{blocked}</p>
      ) : (
        <ClaimForm
          latest={latestLastDay(today)}
          membershipNumber={membershipNumber}
          replacing={hasPending(claims)}
          today={today}
        />
      )}
    </ArcherPage>
  );
}

function cleanNumber(params: { membershipNumber: string }): string {
  return params.membershipNumber.trim();
}

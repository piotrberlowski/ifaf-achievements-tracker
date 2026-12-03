import { reviewClaim } from "@/app/claims/actions";
import { ArcherHero, ArcherPage } from "@/components/ArcherPage";
import { claimStatusLabel } from "@/lib/claims/offer";
import { dublinToday } from "@/lib/claims/term";
import { formatShotDate } from "@/lib/gains/format";
import { claimsForReview, type ReviewClaim } from "@/lib/membership-claims";
import { getSession, holdsPermission } from "@/lib/session";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Membership claims",
  description: "Review membership proofs, approve or reject a claim, and change its last day.",
};

export default async function ClaimsPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const session = await getSession();
  if (!session) return <ClaimsGate detail="Sign in to review membership claims." href="/login?callbackUrl=/claims" link="Sign in" />;
  if (!(await holdsPermission("claims.approve"))) {
    return <ClaimsGate detail="Your account cannot review claims." />;
  }
  const notice = first((await searchParams).notice);
  const today = dublinToday(new Date());
  const claims = await claimsForReview();
  return (
    <ArcherPage>
      <ArcherHero
        detail="Approve, reject, or change the last day. A last day before today removes the private scorecard."
        eyebrow="Review"
        title="Membership claims"
      />
      {notice ? (
        <p role="status">{notice}</p>
      ) : null}
      {claims.length === 0 ? <p>No membership claims.</p> : null}
      {claims.map((claim) => (
        <ClaimCard claim={claim} key={claim.id} today={today} />
      ))}
    </ArcherPage>
  );
}

function ClaimsGate({ detail, href, link }: { detail: string; href?: string; link?: string }) {
  return (
    <ArcherPage>
      <ArcherHero detail={detail} eyebrow="Review" title="Membership claims">
        {href && link ? (
          <Link className="btn btn-primary" href={href}>
            {link}
          </Link>
        ) : null}
      </ArcherHero>
    </ArcherPage>
  );
}

function ClaimCard({ claim, today }: { claim: ReviewClaim; today: string }) {
  const status = claimStatusLabel(claim.status, claim.validUntil, today);
  return (
    <section className="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8">
      <h2 className="text-2xl font-bold">Membership {claim.membershipNumber}</h2>
      <p className="mt-2 text-sm">
        {claim.claimantName} · {claim.claimantEmail}
      </p>
      <p className="mt-2 text-sm font-semibold">{status}</p>
      <p className="mt-2 text-sm">Requested last day {formatShotDate(claim.validUntil)}.</p>
      <ProofView claim={claim} />
      {claim.status === "rejected" ? null : <ReviewForm claim={claim} />}
    </section>
  );
}

function ProofView({ claim }: { claim: ReviewClaim }) {
  if (!claim.proofPath) return <p className="mt-4">No proof image was stored with this claim.</p>;
  return (
    // The proof route checks the session cookie. The image optimizer would fetch it without that cookie.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={`Proof for membership ${claim.membershipNumber}`}
      className="mt-4 max-h-80 rounded-xl border border-base-300"
      src={`/api/claims/${claim.id}/proof`}
    />
  );
}

function ReviewForm({ claim }: { claim: ReviewClaim }) {
  return (
    <form action={reviewClaim} className="mt-6 flex flex-col gap-4">
      <input name="claimId" type="hidden" value={claim.id} />
      <label className="flex flex-col gap-2 text-sm font-semibold" htmlFor={`last-day-${claim.id}`}>
        Last day
        <input
          className="input w-full max-w-xs font-normal"
          defaultValue={claim.validUntil}
          id={`last-day-${claim.id}`}
          name="validUntil"
          required
          type="date"
        />
      </label>
      <div className="flex flex-wrap gap-3">
        {claim.status === "pending" ? (
          <>
            <button className="btn btn-primary" name="intent" type="submit" value="approve">
              Approve
            </button>
            <button className="btn btn-outline" name="intent" type="submit" value="reject">
              Reject
            </button>
          </>
        ) : null}
        <button className="btn btn-accent" name="intent" type="submit" value="save">
          Save last day
        </button>
      </div>
    </form>
  );
}

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

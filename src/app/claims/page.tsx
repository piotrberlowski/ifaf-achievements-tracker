import { reviewClaim } from "@/app/claims/actions";
import { ArcherHero, ArcherPage } from "@/components/ArcherPage";
import { claimStatusLabel } from "@/lib/claims/offer";
import { QUEUE_PAGE_SIZE, reviewQueue } from "@/lib/claims/queue";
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
  searchParams: Promise<{ notice?: string | string[]; status?: string | string[]; q?: string | string[]; page?: string | string[] }>;
}) {
  const session = await getSession();
  if (!session) return <ClaimsGate detail="Sign in to review membership claims." href="/login?callbackUrl=/claims" link="Sign in" />;
  if (!(await holdsPermission("claims.approve"))) {
    return <ClaimsGate detail="Your account cannot review claims." />;
  }
  const params = await searchParams;
  const queue = reviewQueue({ status: first(params.status), q: first(params.q), page: first(params.page) });
  const today = dublinToday(new Date());
  const { claims, total } = await claimsForReview(queue);
  return (
    <ArcherPage>
      <ArcherHero
        detail="Pending claims open first. Approve, refuse with a reason, or change the last day."
        eyebrow="Review"
        title="Membership claims"
      />
      {first(params.notice) ? <p role="status">{first(params.notice)}</p> : null}
      <QueueFilters q={queue.q} status={queue.status} />
      <p className="text-sm">
        {total === 0 ? "No claims match." : `${rangeStart(queue.page, total)}–${rangeEnd(queue.page, total)} of ${total}`}
      </p>
      {claims.map((claim) => (
        <ClaimCard claim={claim} key={claim.id} today={today} />
      ))}
      <QueuePager page={queue.page} q={queue.q} status={queue.status} total={total} />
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

function QueueFilters({ status, q }: { status: string; q: string }) {
  return (
    <form action="/claims" className="flex flex-col gap-4 rounded-2xl border border-base-300 bg-base-100 p-6" method="get">
      <label className="flex flex-col gap-2 text-sm font-semibold" htmlFor="claim-status">
        Status
        <select className="select w-full max-w-xs font-normal" defaultValue={status} id="claim-status" name="status">
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Refused</option>
        </select>
      </label>
      <label className="flex flex-col gap-2 text-sm font-semibold" htmlFor="claim-query">
        Name, email, or membership number
        <input className="input w-full max-w-md font-normal" defaultValue={q} id="claim-query" name="q" type="search" />
      </label>
      <button className="btn btn-primary w-fit" type="submit">
        Show
      </button>
    </form>
  );
}

function QueuePager({ status, q, page, total }: { status: string; q: string; page: number; total: number }) {
  const pages = Math.max(1, Math.ceil(total / QUEUE_PAGE_SIZE));
  return (
    <div className="flex gap-4">
      {page > 1 ? <Link className="link" href={queueHref(status, q, page - 1)}>Previous</Link> : null}
      {page < pages ? <Link className="link" href={queueHref(status, q, page + 1)}>Next</Link> : null}
    </div>
  );
}

function queueHref(status: string, q: string, page: number): string {
  const params = new URLSearchParams({ status, page: String(page) });
  if (q) params.set("q", q);
  return `/claims?${params.toString()}`;
}

function rangeStart(page: number, total: number): number {
  if (total === 0) return 0;
  return (page - 1) * QUEUE_PAGE_SIZE + 1;
}

function rangeEnd(page: number, total: number): number {
  return Math.min(page * QUEUE_PAGE_SIZE, total);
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
      {claim.rejectionReason ? <p className="mt-4">{claim.rejectionReason}</p> : null}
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
      {claim.status === "pending" ? (
        <label className="flex flex-col gap-2 text-sm font-semibold" htmlFor={`reason-${claim.id}`}>
          Reason if you refuse
          <textarea
            className="textarea w-full font-normal"
            id={`reason-${claim.id}`}
            maxLength={500}
            name="reason"
            rows={3}
          />
        </label>
      ) : null}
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
              Refuse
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

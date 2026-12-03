import { Progression, RecordsHeld } from "@/components/ArcherAchievements";
import { ArcherHero, ArcherPage } from "@/components/ArcherPage";
import { loadArcher, type ArcherDetail } from "@/lib/archer";
import { accountView, chosenApproved, pendingClaim, type ClaimSnapshot } from "@/lib/claims/offer";
import { dublinToday } from "@/lib/claims/term";
import type { ClassifiedScore } from "@/lib/gains/classify";
import { claimsForUser, latestRefusal, type Refusal } from "@/lib/membership-claims";
import {
  categoryHref,
  parseCategoryQuery,
  shouldRedirectCategoryQuery,
  type CategoryQuery,
  type SearchParams,
} from "@/lib/search/category-query";
import { getSession } from "@/lib/session";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Scorecard } from "./scorecard";
import { ScorecardFilters } from "./scorecard-filters";
import { ArcherViewTabs } from "./view-tabs";

export const metadata: Metadata = {
  title: "Your archery",
  description: "Your records, GAINS progress, and private classification scorecard.",
};

const scorecardFields = ["discipline", "bow"] as const;

export default async function MePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await getSession();
  if (!session) return <SignedOut />;
  return <SignedInAccount searchParams={searchParams} userId={session.user.id} />;
}

async function SignedInAccount({
  searchParams,
  userId,
}: {
  searchParams: Promise<SearchParams>;
  userId: string;
}) {
  const today = dublinToday(new Date());
  const claims = await claimsForUser(userId);
  const chosen = chosenApproved(claims, today);
  const pending = pendingClaim(claims);
  const view = accountView(chosen, today);
  if (view === "empty" || !chosen) {
    return <EmptyAccount pending={pending} refusal={pending ? null : await latestRefusal(userId)} />;
  }
  return <AccountBody chosen={chosen} pending={pending} renewal={view === "renewal"} searchParams={searchParams} />;
}

async function AccountBody({
  chosen,
  pending,
  renewal,
  searchParams,
}: {
  chosen: ClaimSnapshot;
  pending: ClaimSnapshot | null;
  renewal: boolean;
  searchParams: Promise<SearchParams>;
}) {
  const archer = await loadArcher(chosen.membershipNumber);
  if (!archer) return <MissingArcher membershipNumber={chosen.membershipNumber} pending={pending} renewal={renewal} />;
  if (renewal) return <RenewedArcher archer={archer} pending={pending} />;
  return <PrivateArcher archer={archer} searchParams={searchParams} />;
}

function SignedOut() {
  return (
    <ArcherPage>
      <ArcherHero
        detail="Sign in to see your records, award progress, and classification scorecard."
        eyebrow="Your archery"
        title="Your archery"
      >
        <Link className="btn btn-primary" href="/login?callbackUrl=/me">
          Sign in
        </Link>
      </ArcherHero>
    </ArcherPage>
  );
}

function EmptyAccount({ pending, refusal }: { pending: ClaimSnapshot | null; refusal: Refusal | null }) {
  return (
    <ArcherPage>
      <ArcherHero
        detail={
          pending
            ? "Search again only if this membership number is wrong."
            : "Search for your name or membership number. Open your public page and choose This is Me to send a proof of membership."
        }
        eyebrow="Your archery"
        title="Your archery"
      >
        <Link className="btn btn-primary" href="/archers">
          Search archers
        </Link>
      </ArcherHero>
      {pending ? <PendingNotice claim={pending} /> : null}
      {refusal ? <RefusalNotice refusal={refusal} /> : null}
    </ArcherPage>
  );
}

function PendingNotice({ claim }: { claim: ClaimSnapshot }) {
  return (
    <section className="rounded-2xl border border-base-300 bg-base-100 p-6">
      <h2 className="text-2xl font-bold">Membership {claim.membershipNumber} is pending</h2>
      <p className="mt-3">A reviewer has not decided this claim yet.</p>
      <Link className="btn btn-primary mt-6" href={`/archers/${claim.membershipNumber}/claim`}>
        Open claim
      </Link>
    </section>
  );
}

function RefusalNotice({ refusal }: { refusal: Refusal }) {
  return (
    <section className="rounded-2xl border border-base-300 bg-base-100 p-6">
      <h2 className="text-2xl font-bold">Membership {refusal.membershipNumber} was refused</h2>
      <p className="mt-3">{refusal.reason ?? "No reason was recorded."}</p>
    </section>
  );
}

function RenewedArcher({ archer, pending }: { archer: ArcherDetail; pending: ClaimSnapshot | null }) {
  return (
    <ArcherPage>
      <AccountHero archer={archer}>
        <Link className="btn btn-accent" href={`/archers/${archer.membershipNumber}/claim`}>
          Proof of Renewal
        </Link>
      </AccountHero>
      {pending ? <PendingNotice claim={pending} /> : null}
      <RecordsHeld records={archer.records} />
      <Progression tracks={archer.tracks} />
    </ArcherPage>
  );
}

async function PrivateArcher({
  archer,
  searchParams,
}: {
  archer: ArcherDetail;
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const parsed = parseCategoryQuery(params, scorecardFields);
  if (shouldRedirectCategoryQuery(params, parsed, scorecardFields)) {
    redirect(categoryHref("/me", parsed, scorecardFields));
  }
  const scores = parsed.errors.length === 0 ? archer.scorecard.filter((score) => matches(score, parsed)) : archer.scorecard;

  return (
    <ArcherPage>
      <AccountHero archer={archer}>
        <Link className="btn btn-accent" href={`/archers/${archer.membershipNumber}`}>
          Public page
        </Link>
      </AccountHero>
      <RecordsHeld records={archer.records} />
      <ArcherViewTabs
        progress={<Progression tracks={archer.tracks} />}
        scorecard={
          <section className="flex flex-col gap-4">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold">Classification scorecard</h2>
              <p className="mt-3 leading-7 text-base-content/70">
                Each score is classified once, against the record for that round and class on the day
                it was shot. This list stays on your signed-in page.
              </p>
            </div>
            {parsed.errors.length > 0 ? <FilterErrors errors={parsed.errors} /> : null}
            <ScorecardFilters bow={parsed.bow} discipline={parsed.discipline} />
            <Scorecard scores={scores} total={archer.scorecard.length} />
          </section>
        }
      />
    </ArcherPage>
  );
}

function AccountHero({ archer, children }: { archer: ArcherDetail; children: ReactNode }) {
  return (
    <ArcherHero detail={`Membership ${archer.membershipNumber}`} eyebrow="Your archery" title={archer.name}>
      {children}
    </ArcherHero>
  );
}

function MissingArcher({
  membershipNumber,
  pending,
  renewal,
}: {
  membershipNumber: string;
  pending: ClaimSnapshot | null;
  renewal: boolean;
}) {
  return (
    <ArcherPage>
      <ArcherHero
        detail={`Membership ${membershipNumber} is approved for this account, and it is not in the archer book yet.`}
        eyebrow="Your archery"
        title="Your archery"
      >
        {renewal ? (
          <Link className="btn btn-accent" href={`/archers/${membershipNumber}/claim`}>
            Proof of Renewal
          </Link>
        ) : null}
      </ArcherHero>
      {pending ? <PendingNotice claim={pending} /> : null}
    </ArcherPage>
  );
}

function FilterErrors({ errors }: { errors: CategoryQuery["errors"] }) {
  return (
    <div className="rounded-2xl border border-error/40 bg-error/10 px-4 py-3 text-sm" role="alert">
      <ul className="list-disc pl-5">
        {errors.map((error) => (
          <li key={error.field}>{error.message}</li>
        ))}
      </ul>
    </div>
  );
}

function matches(score: ClassifiedScore, query: CategoryQuery): boolean {
  if (query.discipline && score.awardTrackCode !== query.discipline) return false;
  if (query.bow && score.bowStyleCode !== query.bow) return false;
  return true;
}

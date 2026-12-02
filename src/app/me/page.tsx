import { Progression, RecordsHeld } from "@/components/ArcherAchievements";
import { ArcherHero, ArcherPage } from "@/components/ArcherPage";
import { loadArcher, type ArcherDetail } from "@/lib/archer";
import type { ClassifiedScore } from "@/lib/gains/classify";
import { getPrisma } from "@/lib/prisma";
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
  if (!session) {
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

  const claim = await getPrisma().membershipClaim.findFirst({
    where: { userId: session.user.id, status: "approved" },
    orderBy: [{ reviewedAt: "desc" }, { createdAt: "desc" }],
  });
  if (!claim) {
    return (
      <ArcherPage>
        <ArcherHero
          detail="This page stays empty until a membership claim is approved."
          eyebrow="Your archery"
          title="Your archery"
        />
      </ArcherPage>
    );
  }

  const archer = await loadArcher(claim.membershipNumber);
  if (!archer) return <MissingArcher membershipNumber={claim.membershipNumber} />;
  return <PrivateArcher archer={archer} searchParams={searchParams} />;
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
      <ArcherHero
        detail={`Membership ${archer.membershipNumber}`}
        eyebrow="Your archery"
        title={archer.name}
      >
        <Link className="btn btn-accent" href={`/archers/${archer.membershipNumber}`}>
          Public page
        </Link>
      </ArcherHero>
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

function MissingArcher({ membershipNumber }: { membershipNumber: string }) {
  return (
    <ArcherPage>
      <ArcherHero
        detail={`Membership ${membershipNumber} is approved for this account, and it is not in the archer book yet.`}
        eyebrow="Your archery"
        title="Your archery"
      />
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

import { listStandingRecords } from "@/lib/standing-records";
import {
  initialRecordView,
  standingFilterFields,
  standingFilterQuery,
  withStandingDefaults,
  type RecordView,
  type StandingRecord,
} from "@/lib/records/view-filter";
import {
  categoryHref,
  parseCategoryQuery,
  shouldRedirectCategoryQuery,
  type CategoryQueryError,
  type SearchParams,
} from "@/lib/search/category-query";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

export async function StandingBrowse({
  description,
  explorer,
  lead,
  pathname,
  searchParams,
  title,
}: {
  description: string;
  explorer: (records: StandingRecord[], initial: RecordView) => ReactNode;
  lead?: ReactNode;
  pathname: "/gains" | "/records";
  searchParams: Promise<SearchParams>;
  title: string;
}) {
  const params = await searchParams;
  const parsed = withStandingDefaults(parseCategoryQuery(params, standingFilterFields, standingFilterQuery));
  if (shouldRedirectCategoryQuery(params, parsed, standingFilterFields, standingFilterQuery)) {
    redirect(categoryHref(pathname, parsed, standingFilterFields, standingFilterQuery));
  }
  const records = parsed.errors.length === 0 ? await listStandingRecords() : [];
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16">
      <BackLink />
      <Hero description={description} title={title} />
      {lead}
      {parsed.errors.length > 0 ? <ErrorList errors={parsed.errors} /> : explorer(records, initialRecordView(parsed))}
    </div>
  );
}

function BackLink() {
  return (
    <Link className="link inline-flex items-center gap-2 self-start" href="/">
      <ArrowLeftIcon aria-hidden="true" className="size-4" />
      Back to achievements
    </Link>
  );
}

function Hero({ description, title }: { description: string; title: string }) {
  return (
    <section className="rounded-3xl bg-neutral px-6 py-10 text-neutral-content shadow-xl sm:px-10">
      <h1 className="text-4xl font-bold sm:text-5xl">{title}</h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-neutral-content">{description}</p>
    </section>
  );
}

function ErrorList({ errors }: { errors: CategoryQueryError[] }) {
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

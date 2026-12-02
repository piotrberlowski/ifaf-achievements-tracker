import { ArcherHero, ArcherPage } from "@/components/ArcherPage";
import { searchArchers } from "@/lib/archer";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Find an archer",
  description: "Search GAINS by name or membership number.",
};

export default async function ArcherSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const params = await searchParams;
  const term = first(params.q).trim();
  const matches = term.length >= 2 ? await searchArchers(term) : [];

  return (
    <ArcherPage>
      <Link className="link inline-flex items-center gap-2 self-start" href="/gains">
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        Back to GAINS
      </Link>
      <ArcherHero
        detail="Search by name or membership number to see the records an archer holds and their award progression."
        eyebrow="GAINS search"
        title="Find an archer"
      />
      <SearchForm term={term} />
      <SearchMessage matches={matches} term={term} />
    </ArcherPage>
  );
}

function SearchForm({ term }: { term: string }) {
  return (
    <form action="/archers" className="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8" method="get">
      <label className="flex flex-col gap-2 text-sm font-semibold" htmlFor="archer-results-query">
        Name or membership number
        <input
          className="input w-full font-normal"
          defaultValue={term}
          id="archer-results-query"
          name="q"
          type="search"
        />
      </label>
      <button className="btn btn-primary mt-6" type="submit">
        Search
      </button>
    </form>
  );
}

function SearchMessage({
  matches,
  term,
}: {
  matches: { membershipNumber: string; name: string }[];
  term: string;
}) {
  if (term.length === 0) return null;
  if (term.length < 2) return <p>Type at least two characters.</p>;
  if (matches.length === 0) return <p>No archer matches “{term}”.</p>;
  return (
    <ul className="flex flex-col gap-3">
      {matches.map((match) => (
        <li key={match.membershipNumber}>
          <Link
            className="flex items-center justify-between gap-4 rounded-2xl border border-base-300 bg-base-100 px-5 py-4 shadow-sm hover:border-accent"
            href={`/archers/${match.membershipNumber}`}
          >
            <span className="font-semibold">{match.name}</span>
            <span className="font-mono text-sm text-base-content/70">{match.membershipNumber}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

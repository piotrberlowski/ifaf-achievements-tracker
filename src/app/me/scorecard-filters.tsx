"use client";

import { ChoiceFilter } from "@/components/ChoiceFilter";
import { awardTracks, bowStyles } from "@/lib/reference/catalog";
import { categoryHref, parseCategoryQuery } from "@/lib/search/category-query";
import Link from "next/link";
import { useRouter } from "next/navigation";

const fields = ["discipline", "bow"] as const;

export function ScorecardFilters({ bow, discipline }: { bow: string | null; discipline: string | null }) {
  const router = useRouter();

  function show(nextDiscipline: string | null, nextBow: string | null) {
    const query = parseCategoryQuery(
      {
        discipline: nextDiscipline ?? undefined,
        bow: nextBow ?? undefined,
      },
      fields,
    );
    router.push(categoryHref("/me", query, fields), { scroll: false });
  }

  return (
    <div className="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-6">
        <ChoiceFilter
          legend="Discipline"
          name="discipline"
          onSelect={(value) => show(value === "all" ? null : value, bow)}
          options={[
            { value: "all", label: "All", title: "All disciplines" },
            ...awardTracks.map((track) => ({ value: track.code, label: track.code, title: track.name })),
          ]}
          selected={discipline ?? "all"}
        />
        <ChoiceFilter
          legend="Bow style"
          name="bow"
          onSelect={(value) => show(discipline, value === "all" ? null : value)}
          options={[
            { value: "all", label: "All", title: "All bow styles" },
            ...bowStyles.map((style) => ({ value: style.code, label: style.code, title: style.name })),
          ]}
          selected={bow ?? "all"}
        />
      </div>
      <Link className="btn btn-ghost mt-6" href="/me">
        Clear
      </Link>
    </div>
  );
}

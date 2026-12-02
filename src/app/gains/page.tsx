import { ArcherSearch } from "./archer-search";
import { GainsExplorer } from "./gains-explorer";
import { StandingBrowse } from "../standing-browse";
import type { SearchParams } from "@/lib/search/category-query";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "GAINS thresholds",
  description: "Find the Bronze, Silver, Gold, and Star scores for your discipline and bow style.",
};

export default function GainsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <StandingBrowse
      description="Bronze, Silver, Gold, and Star scores for the open discipline are listed in that tab. Filters narrow the list."
      explorer={(records, initial) => <GainsExplorer initial={initial} records={records} />}
      lead={<ArcherSearch />}
      pathname="/gains"
      searchParams={searchParams}
      title="GAINS thresholds"
    />
  );
}

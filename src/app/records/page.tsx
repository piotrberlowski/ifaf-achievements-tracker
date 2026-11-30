import { RecordsExplorer } from "./records-explorer";
import { StandingBrowse } from "../standing-browse";
import type { SearchParams } from "@/lib/search/category-query";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "IFAF records",
  description: "Find Irish Field Archery Federation records by discipline and bow style.",
};

export default function RecordsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <StandingBrowse
      description="Standing records for the open discipline are listed in that tab. Filters narrow the list."
      explorer={(records, initial) => <RecordsExplorer initial={initial} records={records} />}
      pathname="/records"
      searchParams={searchParams}
      title="IFAF records"
    />
  );
}

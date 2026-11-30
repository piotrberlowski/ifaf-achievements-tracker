import {
  ageDivisionName,
  bowCategoryName,
  disciplineName,
  genderCode,
  genderLabel,
} from "@/app/records/labels";
import { CodedCell, ColumnHead, StandingTable } from "@/components/StandingTable";
import { gainsBands, type GainsBandLevel } from "@/lib/gains/cutoffs";
import { standingThresholds, type GainsThresholdRow } from "@/lib/gains/thresholds";
import { groupStandingsByRound, type RecordView, type StandingRecord } from "@/lib/records/view-filter";

const scoreFormat = new Intl.NumberFormat("en-IE");
const columnCount = 7;

const bandBadgeClass: Record<GainsBandLevel, string> = {
  bronze: "bg-[#8B4E24] text-[#fffdf6]",
  silver: "bg-[#C5CAD3] text-[#1e2a23]",
  gold: "bg-warning text-warning-content",
  star: "bg-[#1D4ED8] text-white",
};

export default function GainsThresholds({ records, view }: { records: StandingRecord[]; view: RecordView }) {
  const rows = standingThresholds(records);
  const heading = `${disciplineName(view.discipline)} · ${bowCategoryName(view.bow)}`;
  return (
    <section aria-labelledby="gains-scores-heading" className="flex flex-col gap-6">
      <div>
        <h2 className="text-2xl font-bold" id="gains-scores-heading">
          {heading}
        </h2>
        <p className="mt-2 text-base-content">
          Each round has its own record. A score on any of these rounds counts toward the same{" "}
          {disciplineName(view.discipline)} pins. Shoot at least the number shown. Two scores at one
          level earn that pin. A Star score also counts as Gold until Hotshot is earned.
        </p>
      </div>
      {rows.length === 0 ? (
        <p className="text-base-content">No standing record matches these filters, so there is no GAINS score.</p>
      ) : (
        <StandingTable
          caption="GAINS scores"
          columnCount={columnCount}
          groups={groupStandingsByRound(rows).map((group) => ({
            key: group.roundCode,
            rows: group.records.map((row) => <ThresholdRow key={rowKey(row)} row={row} />),
            title: group.roundName,
          }))}
          heads={<ThresholdHeads />}
        />
      )}
    </section>
  );
}

function ThresholdHeads() {
  return (
    <>
      {gainsBands.map((band) => (
        <ColumnHead alignRight key={band.level} label={bandLabel(band)} />
      ))}
      <ColumnHead alignRight label="Record" />
      <ColumnHead label="Age" narrow short="Age" />
      <ColumnHead label="Gender" narrow short="G" />
    </>
  );
}

function ThresholdRow({ row }: { row: GainsThresholdRow }) {
  return (
    <tr className="bg-base-200 [&>td]:bg-base-200">
      {gainsBands.map((band) => (
        <td className="text-right" key={band.level}>
          <ScorePill className={bandBadgeClass[band.level]} score={row[band.level]} />
        </td>
      ))}
      <td className="text-right">
        <ScorePill className="badge-accent" score={row.record} />
        <span className="mt-0.5 block text-xs font-normal text-base-content/70">{row.holderName}</span>
      </td>
      <CodedCell code={row.ageDivisionCode} name={ageDivisionName(row.ageDivisionCode)} />
      <CodedCell code={genderCode(row.gender)} name={genderLabel(row.gender)} />
    </tr>
  );
}

function ScorePill({ className, score }: { className: string; score: number }) {
  return <span className={`badge font-semibold tabular-nums ${className}`}>{scoreFormat.format(score)}</span>;
}

function bandLabel(band: (typeof gainsBands)[number]): string {
  return `${band.label} (${band.percent}%)`;
}

function rowKey(row: GainsThresholdRow): string {
  return `${row.roundCode}-${row.ageDivisionCode}-${row.gender}`;
}

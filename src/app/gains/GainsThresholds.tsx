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

type ThresholdGroup = {
  records: GainsThresholdRow[];
  roundCode: string;
  roundName: string;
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
        <ThresholdViews rows={rows} />
      )}
    </section>
  );
}

function ThresholdViews({ rows }: { rows: GainsThresholdRow[] }) {
  const groups = groupStandingsByRound(rows);
  return (
    <>
      <ThresholdCards groups={groups} />
      <ThresholdTable groups={groups} />
    </>
  );
}

function ThresholdCards({ groups }: { groups: ThresholdGroup[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-6 md:hidden">
      {groups.map((group) => (
        <ThresholdRound group={group} key={group.roundCode} />
      ))}
    </div>
  );
}

function ThresholdRound({ group }: { group: ThresholdGroup }) {
  return (
    <section>
      <h3 className="text-xl font-bold text-base-content">{group.roundName}</h3>
      <ul className="mt-3 flex list-none flex-col gap-3 p-0">
        {group.records.map((row) => (
          <ThresholdCard key={rowKey(row)} row={row} />
        ))}
      </ul>
    </section>
  );
}

function ThresholdCard({ row }: { row: GainsThresholdRow }) {
  return (
    <li className="min-w-0 rounded-2xl border border-base-300 bg-base-100 p-4 text-base-content shadow-sm">
      <p className="font-semibold">{cardTitle(row)}</p>
      <dl className="mt-3 flex flex-col gap-2">
        <ThresholdLines row={row} />
      </dl>
    </li>
  );
}

function ThresholdLines({ row }: { row: GainsThresholdRow }) {
  return (
    <>
      {gainsBands.map((band) => (
        <ScoreLine
          className={bandBadgeClass[band.level]}
          key={band.level}
          label={bandLabel(band)}
          score={row[band.level]}
        />
      ))}
      <RecordLine holderName={row.holderName} score={row.record} />
    </>
  );
}

function ScoreLine({ className, label, score }: { className: string; label: string; score: number }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="min-w-0 text-base-content">{label}</dt>
      <ScoreValue className={className} score={score} />
    </div>
  );
}

function ScoreValue({ className, score }: { className: string; score: number }) {
  return (
    <dd className="shrink-0">
      <ScorePill className={`shrink-0 whitespace-nowrap ${className}`} score={score} />
    </dd>
  );
}

function RecordLine({ holderName, score }: { holderName: string; score: number }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-base-content">Record</dt>
      <RecordValue holderName={holderName} score={score} />
    </div>
  );
}

function RecordValue({ holderName, score }: { holderName: string; score: number }) {
  return (
    <dd className="flex min-w-0 flex-1 flex-col items-end">
      <ScorePill className="badge-accent shrink-0 whitespace-nowrap" score={score} />
      <span className="mt-0.5 block w-full break-words text-xs font-normal text-base-content/70">{holderName}</span>
    </dd>
  );
}

function cardTitle(row: GainsThresholdRow): string {
  return `${ageDivisionName(row.ageDivisionCode)} · ${genderLabel(row.gender)}`;
}

function ThresholdTable({ groups }: { groups: ThresholdGroup[] }) {
  return (
    <div className="hidden md:block">
      <StandingTable
        caption="GAINS scores"
        columnCount={columnCount}
        groups={groups.map((group) => ({
          key: group.roundCode,
          rows: group.records.map((row) => <ThresholdRow key={rowKey(row)} row={row} />),
          title: group.roundName,
        }))}
        heads={<ThresholdHeads />}
      />
    </div>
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

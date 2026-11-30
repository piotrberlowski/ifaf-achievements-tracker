import { ageDivisionName, bowCategoryName, disciplineName, genderCode, genderLabel, standingSummary } from "@/app/records/labels";
import { CodedCell, ColumnHead, StandingTable } from "@/components/StandingTable";
import { groupStandingsByRound, type RecordView, type StandingRecord } from "@/lib/records/view-filter";

const achievedDate = new Intl.DateTimeFormat("en-IE", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function RecordResults({ records, view }: { records: StandingRecord[]; view: RecordView }) {
  return (
    <section aria-labelledby="record-results" className="flex flex-col gap-6">
      <div>
        <h2 className="text-2xl font-bold" id="record-results">
          {resultHeading(view)}
        </h2>
        <p className="mt-2 text-base-content">{standingSummary(view, records.length)}</p>
      </div>
      {records.length === 0 ? (
        <p className="text-base-content">No standing record matches these filters.</p>
      ) : (
        <RecordTable records={records} />
      )}
    </section>
  );
}

function resultHeading(view: RecordView): string {
  return `${disciplineName(view.discipline)} · ${bowCategoryName(view.bow)}`;
}

function RecordTable({ records }: { records: StandingRecord[] }) {
  return (
    <StandingTable
      caption="Standing records"
      columnCount={5}
      columns={<RecordColumns />}
      groups={groupStandingsByRound(records).map((group) => ({
        key: group.roundCode,
        rows: group.records.map((record) => <RecordRow key={rowKey(group.roundCode, record)} record={record} />),
        title: group.roundName,
      }))}
      heads={<RecordHeads />}
    />
  );
}

function RecordColumns() {
  return (
    <colgroup>
      <col />
      <col className="w-14 md:w-20" />
      <col />
      <col className="w-8 md:w-28" />
      <col className="w-8 md:w-24" />
    </colgroup>
  );
}

function RecordHeads() {
  return (
    <>
      <ColumnHead label="Event" />
      <ColumnHead label="Score" />
      <ColumnHead label="Archer" />
      <ColumnHead label="Age" narrow short="Age" />
      <ColumnHead label="Gender" narrow short="G" />
    </>
  );
}

function RecordRow({ record }: { record: StandingRecord }) {
  return (
    <tr className="bg-base-200 [&>td]:bg-base-200">
      <td>
        <EventCell record={record} />
      </td>
      <td>
        <span className="badge badge-accent font-semibold tabular-nums">{record.score.toLocaleString("en-IE")}</span>
      </td>
      <td>{record.holder}</td>
      <CodedCell code={record.ageCode} name={ageDivisionName(record.ageCode)} />
      <CodedCell code={genderCode(record.gender)} name={genderLabel(record.gender)} />
    </tr>
  );
}

function rowKey(roundCode: string, record: StandingRecord): string {
  return `${roundCode}-${record.ageCode}-${record.gender}`;
}

function EventCell({ record }: { record: StandingRecord }) {
  const dated = record.effectiveOn ? achievedDate.format(new Date(record.effectiveOn)) : null;
  const event = record.eventName === "Imported record" ? null : record.eventName;
  if (dated && event) return <DatedEvent dated={dated} event={event} />;
  if (dated) return <span className="whitespace-nowrap">{dated}</span>;
  if (event) return event;
  return <span className="text-base-content">Date unknown</span>;
}

function DatedEvent({ dated, event }: { dated: string; event: string }) {
  return (
    <div>
      <div className="whitespace-nowrap">{dated}</div>
      <div className="text-sm text-base-content">{event}</div>
    </div>
  );
}

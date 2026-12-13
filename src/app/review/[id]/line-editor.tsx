import type { ReviewEntry } from "@/lib/submissions";
import { saveLines } from "../actions";

export function LineEditor({
  submissionId,
  rows,
}: {
  submissionId: string;
  rows: { entry: ReviewEntry; suggestions: string }[];
}) {
  return (
    <form action={saveLines} className="flex flex-col gap-4">
      <input name="submissionId" type="hidden" value={submissionId} />
      {rows.map((row) => (
        <LineCard entry={row.entry} key={row.entry.id} suggestions={row.suggestions} />
      ))}
      <button className="btn btn-primary w-fit" type="submit">
        Save lines
      </button>
    </form>
  );
}

function LineCard({ entry, suggestions }: { entry: ReviewEntry; suggestions: string }) {
  return (
    <section className="rounded-2xl border border-base-300 bg-base-100 p-6">
      <LineFields entry={entry} />
      <LineFacts entry={entry} />
      <SuggestionText suggestions={suggestions} />
    </section>
  );
}

function LineFields({ entry }: { entry: ReviewEntry }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="flex flex-col gap-2 text-sm font-semibold" htmlFor={`membership-${entry.id}`}>
        Membership number
        <input
          className="input w-full font-normal"
          defaultValue={entry.membershipNumber}
          id={`membership-${entry.id}`}
          name={`membership-${entry.id}`}
          type="text"
        />
      </label>
      <label className="flex flex-col gap-2 text-sm font-semibold" htmlFor={`name-${entry.id}`}>
        Archer name
        <input
          className="input w-full font-normal"
          defaultValue={entry.archerName}
          id={`name-${entry.id}`}
          name={`name-${entry.id}`}
          type="text"
        />
      </label>
    </div>
  );
}

function LineFacts({ entry }: { entry: ReviewEntry }) {
  return (
    <p className="mt-4 text-sm">
      {entry.classCode} · {entry.score ?? "No score"} · {entry.club || "No club"}
    </p>
  );
}

function SuggestionText({ suggestions }: { suggestions: string }) {
  if (!suggestions) return null;
  return <p className="mt-3 font-semibold">{suggestions}</p>;
}

export function LineList({ rows }: { rows: { entry: ReviewEntry; suggestions: string }[] }) {
  return (
    <div className="flex flex-col gap-4">
      {rows.map((row) => (
        <LineReadout entry={row.entry} key={row.entry.id} suggestions={row.suggestions} />
      ))}
    </div>
  );
}

function LineReadout({ entry, suggestions }: { entry: ReviewEntry; suggestions: string }) {
  return (
    <section className="rounded-2xl border border-base-300 bg-base-100 p-6">
      <h2 className="text-xl font-bold">{entry.archerName || "Unnamed archer"}</h2>
      <p className="mt-2 text-sm">Membership {entry.membershipNumber || "blank"}</p>
      <LineFacts entry={entry} />
      <SuggestionText suggestions={suggestions} />
    </section>
  );
}

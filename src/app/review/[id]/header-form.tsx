import { saveHeader } from "../actions";

export function HeaderForm({
  submissionId,
  name,
  startsOn,
  roundCode,
  club,
  rounds,
}: {
  submissionId: string;
  name: string;
  startsOn: string | null;
  roundCode: string;
  club: string;
  rounds: { code: string; label: string }[];
}) {
  return (
    <form action={saveHeader} className="flex flex-col gap-4 rounded-2xl border border-base-300 bg-base-100 p-6">
      <input name="submissionId" type="hidden" value={submissionId} />
      <NameField name={name} />
      <DateField startsOn={startsOn} />
      <RoundField roundCode={roundCode} rounds={rounds} />
      <ClubField club={club} />
      <button className="btn btn-primary w-fit" type="submit">
        Save tournament
      </button>
    </form>
  );
}

function NameField({ name }: { name: string }) {
  return (
    <label className="flex flex-col gap-2 text-sm font-semibold" htmlFor="tournament-name">
      Tournament name
      <input className="input w-full font-normal" defaultValue={name} id="tournament-name" name="name" type="text" />
    </label>
  );
}

function DateField({ startsOn }: { startsOn: string | null }) {
  return (
    <label className="flex flex-col gap-2 text-sm font-semibold" htmlFor="tournament-date">
      Date
      <input
        className="input w-full max-w-xs font-normal"
        defaultValue={startsOn ?? ""}
        id="tournament-date"
        name="date"
        type="date"
      />
    </label>
  );
}

function RoundField({ roundCode, rounds }: { roundCode: string; rounds: { code: string; label: string }[] }) {
  return (
    <label className="flex flex-col gap-2 text-sm font-semibold" htmlFor="tournament-round">
      Round
      <select className="select w-full max-w-md font-normal" defaultValue={roundCode} id="tournament-round" name="round">
        {rounds.map((round) => (
          <option key={round.code} value={round.code}>
            {round.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function ClubField({ club }: { club: string }) {
  return (
    <label className="flex flex-col gap-2 text-sm font-semibold" htmlFor="tournament-club">
      Club
      <input className="input w-full font-normal" defaultValue={club} id="tournament-club" name="club" type="text" />
    </label>
  );
}

export function HeaderSummary({
  name,
  startsOn,
  roundCode,
  club,
}: {
  name: string;
  startsOn: string | null;
  roundCode: string;
  club: string;
}) {
  return (
    <section className="rounded-2xl border border-base-300 bg-base-100 p-6">
      <h2 className="text-xl font-bold">Tournament</h2>
      <p className="mt-2">{name}</p>
      <p className="mt-2 text-sm">{startsOn ?? "No date"} · {roundCode} · {club || "No club"}</p>
      <p className="mt-4">This submission can no longer be edited.</p>
    </section>
  );
}

import { TrackTimeline } from "@/components/TrackTimeline";
import { nextRequirement, type HeldRecord, type ProgressionTrack } from "@/lib/gains/classify";
import { formatShotDate } from "@/lib/gains/format";
import { awardTracks } from "@/lib/reference/catalog";

function genderName(gender: ProgressionTrack["gender"]): string {
  return gender === "female" ? "Female" : "Male";
}

export function ArcherAchievements({
  records,
  tracks,
}: {
  records: HeldRecord[];
  tracks: ProgressionTrack[];
}) {
  return (
    <>
      <RecordsHeld records={records} />
      <Progression tracks={tracks} />
    </>
  );
}

export function RecordsHeld({ records }: { records: HeldRecord[] }) {
  return (
    <section className="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8">
      <h2 className="text-2xl font-bold">Records held</h2>
      <p className="mt-3 max-w-2xl leading-7 text-base-content/70">
        The records this membership currently holds. A later tie does not replace the earlier holder.
      </p>
      {records.length === 0 ? (
        <p className="mt-6">This archer does not hold a record.</p>
      ) : (
        <RecordTable records={records} />
      )}
    </section>
  );
}

function RecordTable({ records }: { records: HeldRecord[] }) {
  return (
    <div className="mt-6 overflow-x-auto">
      <table className="table table-sm">
        <thead>
          <tr>
            <th scope="col">Round</th>
            <th scope="col">Class</th>
            <th scope="col">Score</th>
            <th scope="col">Date</th>
            <th scope="col">Competition</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.scoreId}>
              <td>{record.roundName}</td>
              <td className="font-mono">{record.classCode}</td>
              <td className="font-semibold">{record.score}</td>
              <td>{formatShotDate(record.shotOn)}</td>
              <td>{record.competitionName}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Progression({ tracks }: { tracks: ProgressionTrack[] }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="max-w-2xl">
        <h2 className="text-2xl font-bold">Achievement progression</h2>
        <p className="mt-3 leading-7 text-base-content/70">
          Each class and discipline has its own track, from the start through Star. Bronze, Silver,
          Gold, and Star each need two scores in that band. Hotshot needs eight scores that classify
          as Gold. A 90% score counts as Gold until Hotshot is complete.
        </p>
      </div>
      {tracks.length === 0 ? (
        <div className="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8">
          <p>This archer has no scores on a GAINS track.</p>
        </div>
      ) : (
        classGroups(tracks).map((group) => (
          <ClassCard key={group[0]?.classCode} tracks={group} />
        ))
      )}
    </section>
  );
}

function classGroups(tracks: ProgressionTrack[]): ProgressionTrack[][] {
  const groups: ProgressionTrack[][] = [];
  for (const track of tracks) {
    const current = groups.at(-1);
    if (current?.[0]?.classCode === track.classCode) current.push(track);
    else groups.push([track]);
  }
  return groups;
}

function ClassCard({ tracks }: { tracks: ProgressionTrack[] }) {
  const sample = tracks[0];
  if (!sample) return null;
  const open = openTrackCode(tracks);
  return (
    <article className="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8">
      <h3 className="text-xl font-bold">
        {sample.ageDivisionName} {genderName(sample.gender)} {sample.bowStyleName}
      </h3>
      <p className="mt-1 font-mono text-sm text-base-content/70">{sample.classCode}</p>
      <div className="tabs mt-6 gap-2 [&>.tab]:!rounded-full [&>.tab]:!border [&>.tab]:!border-base-300 [&>.tab]:!px-4 [&>.tab]:!text-base-content [&>input:checked]:!border-secondary [&>input:checked]:!bg-secondary [&>input:checked]:!font-semibold [&>input:checked]:!text-secondary-content">
        {awardTracks.map((spec) => (
          <TrackTab
            checked={spec.code === open}
            key={spec.code}
            label={spec.name}
            name={`class-track-${sample.classCode}`}
            track={tracks.find((track) => track.awardTrackCode === spec.code)}
          />
        ))}
      </div>
    </article>
  );
}

function openTrackCode(tracks: ProgressionTrack[]): string {
  const present = awardTracks.find((spec) =>
    tracks.some((track) => track.awardTrackCode === spec.code),
  );
  return present?.code ?? awardTracks[0].code;
}

function TrackTab({
  checked,
  label,
  name,
  track,
}: {
  checked: boolean;
  label: string;
  name: string;
  track: ProgressionTrack | undefined;
}) {
  return (
    <>
      <input aria-label={label} className="tab" defaultChecked={checked} name={name} type="radio" />
      <div className="tab-content pt-4">
        {track ? <TrackBody track={track} /> : <p>No scores on this track.</p>}
      </div>
    </>
  );
}

function TrackBody({ track }: { track: ProgressionTrack }) {
  return (
    <>
      <p className="text-sm font-semibold text-accent">{nextRequirement(track)}</p>
      <TrackTimeline stations={track.stations} targets={track.targets} />
    </>
  );
}

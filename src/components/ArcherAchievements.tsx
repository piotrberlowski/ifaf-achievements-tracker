import { TrackTimeline } from "@/components/TrackTimeline";
import { nextRequirement, type HeldRecord, type ProgressionTrack } from "@/lib/gains/classify";
import { formatShotDate } from "@/lib/gains/format";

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
        tracks.map((track) => <TrackCard key={`${track.classCode}-${track.awardTrackCode}`} track={track} />)
      )}
    </section>
  );
}

function TrackCard({ track }: { track: ProgressionTrack }) {
  return (
    <article className="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold">
            {track.ageDivisionName} {genderName(track.gender)} {track.bowStyleName}
          </h3>
          <p className="mt-1 text-sm text-base-content/70">
            <span className="font-mono">{track.classCode}</span>
            {" · "}
            {track.awardTrackName}
          </p>
        </div>
        <p className="text-sm font-semibold text-accent">{nextRequirement(track)}</p>
      </div>
      <TrackTimeline stations={track.stations} />
    </article>
  );
}

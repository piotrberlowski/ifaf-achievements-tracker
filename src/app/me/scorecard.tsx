import type { ClassifiedScore } from "@/lib/gains/classify";
import { formatShotDate } from "@/lib/gains/format";

export function Scorecard({ scores, total }: { scores: ClassifiedScore[]; total: number }) {
  if (total === 0) return <p>No scores are recorded for this membership.</p>;
  if (scores.length === 0) return <p>No scores match this discipline and bow style.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="table table-sm">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Competition</th>
            <th scope="col">Round</th>
            <th scope="col">Class</th>
            <th scope="col">Score</th>
          </tr>
        </thead>
        <tbody>
          {scores.map((score) => (
            <ScoreRow key={score.id} score={score} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ScoreRow({ score }: { score: ClassifiedScore }) {
  return (
    <tr>
      <td>{formatShotDate(score.shotOn)}</td>
      <td>{score.competitionName}</td>
      <td>{score.roundName}</td>
      <td className="font-mono">{score.classCode}</td>
      <td className="font-semibold">{score.score}</td>
    </tr>
  );
}

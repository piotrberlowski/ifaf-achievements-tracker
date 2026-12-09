import { formatShotDate } from "@/lib/gains/format";
import type { PendingSummary } from "@/lib/submissions";
import Link from "next/link";

export function SubmissionList({ submissions }: { submissions: PendingSummary[] }) {
  if (submissions.length === 0) return <p>No results are waiting for review.</p>;
  return (
    <ul className="flex flex-col gap-3">
      {submissions.map((submission) => (
        <SubmissionItem key={submission.id} submission={submission} />
      ))}
    </ul>
  );
}

function SubmissionItem({ submission }: { submission: PendingSummary }) {
  return (
    <li className="rounded-2xl border border-base-300 bg-base-100 p-6">
      <h2 className="text-xl font-bold">
        <Link className="link" href={`/review/${submission.id}`}>
          {submission.name}
        </Link>
      </h2>
      <p className="mt-2 text-sm">
        {formatShotDate(submission.startsOn)} · {submission.roundCode} · {submission.lineCount} lines
      </p>
    </li>
  );
}

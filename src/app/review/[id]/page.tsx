import { ArcherHero, ArcherPage } from "@/components/ArcherPage";
import { namesMatch } from "@/lib/import/names";
import { applyLineChecks, nameMembershipCheck, unknownArcherCheck } from "@/lib/review/checks";
import { orderForReview, roundOptions, sharedClub, suggestionText } from "@/lib/review/present";
import { loadReviewBook, readManualSubmission, selectableRounds, type ReviewSubmission } from "@/lib/submissions";
import type { Metadata } from "next";
import { firstNotice, reviewAccess } from "../access";
import { ReviewGate } from "../gate";
import { HeaderForm, HeaderSummary } from "./header-form";
import { LineEditor, LineList } from "./line-editor";

export const metadata: Metadata = {
  title: "Review results",
  description: "Check each result line and correct the tournament or the archer before anything is published.",
};

export default async function ReviewSubmissionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const gate = await reviewAccess();
  if (gate) return gate;
  const { id } = await params;
  const submission = await readManualSubmission(id);
  if (!submission) return <ReviewGate detail="This submission is not available." />;
  const notice = firstNotice((await searchParams).notice);
  return <ReviewBody notice={notice} submission={submission} />;
}

async function ReviewBody({ notice, submission }: { notice: string; submission: ReviewSubmission }) {
  const [book, rounds] = await Promise.all([loadReviewBook(), selectableRounds()]);
  const rows = reviewedRows(submission, book);
  const club = sharedClub(submission.entries.map((entry) => entry.club));
  const options = roundOptions(rounds, submission.roundCode);
  const pending = submission.status === "pending";
  return (
    <ArcherPage>
      <ArcherHero
        detail="Suggestions compare each line with the membership book. Saving does not publish these results."
        eyebrow="Review"
        title={submission.name}
      />
      {notice ? <p role="status">{notice}</p> : null}
      {pending ? (
        <HeaderForm
          club={club}
          name={submission.name}
          roundCode={submission.roundCode}
          rounds={options}
          startsOn={submission.startsOn}
          submissionId={submission.id}
        />
      ) : (
        <HeaderSummary club={club} name={submission.name} roundCode={submission.roundCode} startsOn={submission.startsOn} />
      )}
      {pending ? <LineEditor rows={rows} submissionId={submission.id} /> : <LineList rows={rows} />}
    </ArcherPage>
  );
}

function reviewedRows(submission: ReviewSubmission, book: Awaited<ReturnType<typeof loadReviewBook>>) {
  const lines = submission.entries.map((entry) => ({
    membershipNumber: entry.membershipNumber,
    archerName: entry.archerName,
  }));
  const suggestions = applyLineChecks(lines, book, [unknownArcherCheck, nameMembershipCheck(namesMatch)]);
  return orderForReview(submission.entries, suggestions).map((row) => ({
    entry: row.line,
    suggestions: suggestionText(row.suggestions),
  }));
}


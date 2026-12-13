import { ArcherHero, ArcherPage } from "@/components/ArcherPage";
import { listPendingManualSubmissions } from "@/lib/submissions";
import type { Metadata } from "next";
import { firstNotice, reviewAccess } from "./access";
import { SubmissionList } from "./submission-list";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = {
  title: "Tournament results",
  description: "Upload an IFAF results workbook or a CSV and review it before anything is published.",
};

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const gate = await reviewAccess();
  if (gate) return gate;
  const notice = firstNotice((await searchParams).notice);
  const submissions = await listPendingManualSubmissions();
  return (
    <ArcherPage>
      <ArcherHero
        detail="Upload one shoot-results workbook or one CSV. Nothing is published from this page."
        eyebrow="Review"
        title="Tournament results"
      />
      {notice ? <div className="alert alert-error" role="alert">{notice}</div> : null}
      <UploadForm />
      <SubmissionList submissions={submissions} />
    </ArcherPage>
  );
}

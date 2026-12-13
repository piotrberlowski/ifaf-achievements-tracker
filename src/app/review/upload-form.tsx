"use client";

import { PendingProgress } from "@/components/PendingProgress";
import { useFormStatus } from "react-dom";
import { uploadResults } from "./actions";

export function UploadForm() {
  return (
    <form action={uploadResults} className="flex flex-col gap-4 rounded-2xl border border-base-300 bg-base-100 p-6">
      <label className="flex flex-col gap-2 text-sm font-semibold" htmlFor="results-file">
        IFAF workbook or CSV
        <input
          accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          className="file-input w-full max-w-xl font-normal"
          id="results-file"
          name="file"
          type="file"
        />
      </label>
      <p className="text-sm">One .xlsx shoot-results workbook or one .csv file, up to 5 MiB.</p>
      <UploadSubmit />
    </form>
  );
}

function UploadSubmit() {
  const { pending } = useFormStatus();

  return (
    <>
      <button className="btn btn-primary w-fit" disabled={pending} type="submit">
        Upload results
      </button>
      {pending ? <PendingProgress label="Uploading and processing the results file" /> : null}
    </>
  );
}

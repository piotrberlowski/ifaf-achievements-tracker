import { uploadResults } from "./actions";

export function UploadForm() {
  return (
    <form action={uploadResults} className="flex flex-col gap-4 rounded-2xl border border-base-300 bg-base-100 p-6">
      <label className="flex flex-col gap-2 text-sm font-semibold" htmlFor="results-file">
        IFAF workbook or CSV
        <input
          accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          className="block w-full max-w-xl text-sm font-normal"
          id="results-file"
          name="file"
          type="file"
        />
      </label>
      <p className="text-sm">One .xlsx shoot-results workbook or one .csv file, up to 5 MiB.</p>
      <button className="btn btn-primary w-fit" type="submit">
        Upload results
      </button>
    </form>
  );
}

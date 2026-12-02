export function ArcherSearch() {
  return (
    <form
      action="/archers"
      className="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8"
      method="get"
    >
      <h2 className="text-2xl font-bold">Find an archer</h2>
      <p className="mt-3 max-w-2xl leading-7 text-base-content/70">
        Search by name or membership number to open that archer&apos;s records and award progression.
      </p>
      <label className="mt-6 flex flex-col gap-2 text-sm font-semibold" htmlFor="archer-query">
        Name or membership number
        <input
          className="input w-full font-normal"
          id="archer-query"
          name="q"
          placeholder="For example, Murphy or 23439"
          type="search"
        />
      </label>
      <button className="btn btn-primary mt-6" type="submit">
        Search
      </button>
    </form>
  );
}

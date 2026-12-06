export function PendingProgress({ label }: { label: string }) {
  return (
    <label className="flex w-full flex-col gap-2 text-sm font-semibold">
      {label}
      <progress className="progress progress-primary w-full" />
    </label>
  );
}

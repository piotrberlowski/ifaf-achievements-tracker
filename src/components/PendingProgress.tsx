export function PendingProgress({
  label,
  onSecondary = false,
}: {
  label: string;
  onSecondary?: boolean;
}) {
  const bar = onSecondary ? "progress w-full !text-secondary-content" : "progress progress-primary w-full";
  return (
    <label className="flex w-full flex-col gap-2 text-sm font-semibold">
      {label}
      <progress className={bar} />
    </label>
  );
}

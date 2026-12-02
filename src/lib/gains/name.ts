export type ArcherName = {
  fullName: string;
  approvedAt: Date | null;
  createdAt: Date;
};

/** Latest approved name, otherwise the latest name on the membership. */
export function currentArcherName(names: readonly ArcherName[]): string {
  const approved = names
    .filter((name) => name.approvedAt)
    .sort((left, right) => right.approvedAt!.getTime() - left.approvedAt!.getTime());
  if (approved[0]) return approved[0].fullName;

  const latest = [...names].sort(
    (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
  );
  return latest[0]?.fullName ?? "Unnamed archer";
}

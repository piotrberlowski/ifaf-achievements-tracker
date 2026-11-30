import type { ReactNode } from "react";

export function ColumnHead({
  alignRight = false,
  label,
  narrow = false,
  short,
}: {
  alignRight?: boolean;
  label: string;
  narrow?: boolean;
  short?: string;
}) {
  return (
    <th className={`bg-accent text-accent-content ${headClass(narrow, alignRight)}`} scope="col">
      <ColumnLabel label={label} short={short} />
    </th>
  );
}

export function CodedCell({ code, name }: { code: string; name: string }) {
  return (
    <td className="px-0.5 text-center md:px-3 md:text-left" title={name}>
      <span className="md:hidden">{code}</span>
      <span className="hidden md:inline">{name}</span>
    </td>
  );
}

export function StandingTable({
  caption,
  columnCount,
  columns,
  groups,
  heads,
}: {
  caption: string;
  columnCount: number;
  columns?: ReactNode;
  groups: { key: string; rows: ReactNode; title: string }[];
  heads: ReactNode;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-base-300 bg-base-100">
      <table className="table table-xs w-full table-fixed text-base-content md:table-sm">
        <caption className="sr-only">{caption}</caption>
        {columns}
        <thead>
          <tr>{heads}</tr>
        </thead>
        <tbody>
          {groups.map((group) => (
            <RoundGroup columnCount={columnCount} key={group.key} rows={group.rows} title={group.title} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ColumnLabel({ label, short }: { label: string; short?: string }) {
  if (!short) return label;
  return (
    <>
      <span className="md:hidden">{short}</span>
      <span className="hidden md:inline">{label}</span>
    </>
  );
}

function RoundGroup({
  columnCount,
  rows,
  title,
}: {
  columnCount: number;
  rows: ReactNode;
  title: string;
}) {
  return (
    <>
      <tr className="bg-neutral text-neutral-content">
        <th className="bg-neutral text-neutral-content" colSpan={columnCount} scope="colgroup">
          {title}
        </th>
      </tr>
      {rows}
    </>
  );
}

function headClass(narrow: boolean, alignRight: boolean): string {
  if (narrow) return "px-0.5 text-center md:px-3 md:text-left";
  if (alignRight) return "text-right";
  return "";
}

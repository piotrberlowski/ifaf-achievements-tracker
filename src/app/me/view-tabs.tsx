import type { ReactNode } from "react";

export function ArcherViewTabs({
  progress,
  scorecard,
}: {
  progress: ReactNode;
  scorecard: ReactNode;
}) {
  return (
    <div className="tabs tabs-lift">
      <input aria-label="Progress" className="tab" defaultChecked name="me-archer-view" type="radio" />
      <div className="tab-content rounded-box border-base-300 bg-base-100 p-6 sm:p-8">{progress}</div>
      <input aria-label="Classification scorecard" className="tab" name="me-archer-view" type="radio" />
      <div className="tab-content rounded-box border-base-300 bg-base-100 p-6 sm:p-8">{scorecard}</div>
    </div>
  );
}

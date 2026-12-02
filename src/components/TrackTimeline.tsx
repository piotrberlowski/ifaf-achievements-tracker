"use client";

import { stationLabel, type ProgressStation } from "@/lib/gains/classify";
import { formatShotDate } from "@/lib/gains/format";
import { useState, type CSSProperties } from "react";

export function TrackTimeline({ stations }: { stations: ProgressStation[] }) {
  const [selected, setSelected] = useState(() => currentStationIndex(stations));
  const station = stations[selected];

  return (
    <div className="mt-8">
      <ul className="timeline timeline-vertical w-full sm:timeline-horizontal">
        {stations.map((item, index) => (
          <StationStep
            key={item.level}
            afterComplete={stationPassed(stations, index)}
            beforeComplete={index > 0 && stationPassed(stations, index - 1)}
            onSelect={() => setSelected(index)}
            selected={index === selected}
            showAfter={index < stations.length - 1}
            showBefore={index > 0}
            station={item}
            surpassed={laterPinIssued(stations, index)}
          />
        ))}
      </ul>
      {station ? (
        <div className="mt-6 hidden rounded-2xl border border-base-300 bg-base-200/40 p-4 sm:block">
          <StationDetail station={station} surpassed={laterPinIssued(stations, selected)} />
        </div>
      ) : null}
    </div>
  );
}

function StationStep({
  afterComplete,
  beforeComplete,
  onSelect,
  selected,
  showAfter,
  showBefore,
  station,
  surpassed,
}: {
  afterComplete: boolean;
  beforeComplete: boolean;
  onSelect: () => void;
  selected: boolean;
  showAfter: boolean;
  showBefore: boolean;
  station: ProgressStation;
  surpassed: boolean;
}) {
  const label = station.level === "start" ? "Start" : stationLabel(station.level);
  return (
    <li>
      {showBefore ? <hr className={beforeComplete ? "bg-success" : undefined} /> : null}
      <button
        aria-label={`${label}, ${progressText(station)}`}
        aria-pressed={selected}
        className={`timeline-start relative mb-3 rounded-full px-2 py-0.5 text-sm font-semibold ${selected ? "bg-secondary text-secondary-content" : ""}`}
        onClick={onSelect}
        type="button"
      >
        {selected ? <ArrowDown /> : null}
        {label}
      </button>
      <div className="timeline-middle relative" onClick={onSelect}>
        <StationProgress station={station} />
        {selected ? <ArrowUp /> : null}
      </div>
      {selected ? (
        <div className="timeline-end timeline-box mt-3 w-full max-w-xs text-start sm:hidden">
          <StationDetail station={station} surpassed={surpassed} />
        </div>
      ) : null}
      {showAfter ? <hr className={afterComplete ? "bg-success" : undefined} /> : null}
    </li>
  );
}

function ArrowDown() {
  return (
    <span
      aria-hidden="true"
      className="absolute -top-2.5 left-1/2 -translate-x-1/2 border-x-[7px] border-x-transparent border-t-[8px] border-t-accent"
    />
  );
}

function ArrowUp() {
  return (
    <span
      aria-hidden="true"
      className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 border-x-[7px] border-x-transparent border-b-[8px] border-b-accent"
    />
  );
}

function StationProgress({ station }: { station: ProgressStation }) {
  const value = progressValue(station);
  const label = station.level === "start" ? "Start" : stationLabel(station.level);
  return (
    <div className="inline-grid">
      <div aria-hidden="true" className="radial-progress col-start-1 row-start-1 text-base-content/20" style={ringStyle(100)} />
      <div
        aria-label={`${label}, ${progressText(station)}`}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={value}
        className={`radial-progress col-start-1 row-start-1 ${progressTone(station)}`}
        role="progressbar"
        style={ringStyle(value)}
      >
        <span className="text-sm font-bold text-base-content">{progressText(station)}</span>
      </div>
    </div>
  );
}

function StationDetail({ station, surpassed }: { station: ProgressStation; surpassed: boolean }) {
  const label = station.level === "start" ? "Start" : stationLabel(station.level);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="font-semibold">{label}</h4>
        {station.confirmation === "issued" ? <span className="badge badge-success badge-sm">Issued</span> : null}
        {station.confirmation === "pending" ? <span className="badge badge-warning badge-sm">Pending</span> : null}
      </div>
      <StationScores station={station} surpassed={surpassed} />
    </>
  );
}

function StationScores({ station, surpassed }: { station: ProgressStation; surpassed: boolean }) {
  if (station.level === "start") {
    return <p className="mt-1 text-sm text-base-content/70">The track begins here.</p>;
  }
  if (surpassed && station.slots.every((slot) => !slot.filled)) {
    return <p className="mt-1 text-sm text-base-content/70">Surpassed</p>;
  }
  return (
    <ul className={station.level === "hotshot" ? "mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm" : "mt-2 flex flex-col gap-1 text-sm"}>
      {station.slots.map((slot, index) => (
        <li key={`${station.level}-${index}`}>
          {slot.filled ? (
            <>
              <span className="font-semibold">{slot.score}</span>
              <span className="text-base-content/70"> · {formatShotDate(slot.shotOn)}</span>
            </>
          ) : (
            <span className="text-base-content/50">{surpassed ? "Surpassed" : "Open"}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

function ringStyle(value: number): CSSProperties {
  return { "--value": value, "--size": "3.5rem", "--thickness": "4px" } as CSSProperties;
}

function currentStationIndex(stations: ProgressStation[]): number {
  let furthest = 0;
  stations.forEach((station, index) => {
    if (station.level === "start") return;
    if (station.slots.some((slot) => slot.filled) || station.confirmation) furthest = index;
  });
  for (let index = furthest; index < stations.length; index += 1) {
    const station = stations[index];
    if (station.level === "start") continue;
    const open = station.slots.some((slot) => !slot.filled);
    if (open && !laterPinIssued(stations, index)) return index;
  }
  return Math.max(stations.length - 1, 0);
}

function laterPinIssued(stations: ProgressStation[], index: number): boolean {
  return stations.slice(index + 1).some((station) => station.confirmation === "issued");
}

function stationPassed(stations: ProgressStation[], index: number): boolean {
  return stationReached(stations[index]) || laterPinIssued(stations, index);
}

function stationReached(station: ProgressStation): boolean {
  return station.level === "start" || progressValue(station) === 100;
}

function progressValue(station: ProgressStation): number {
  if (station.level === "start") return 100;
  const filled = station.slots.filter((slot) => slot.filled).length;
  if (station.slots.length === 0) return 0;
  return Math.round((filled / station.slots.length) * 100);
}

function progressText(station: ProgressStation): string {
  if (station.level === "start") return "0";
  const filled = station.slots.filter((slot) => slot.filled).length;
  return `${filled}/${station.slots.length}`;
}

function progressTone(station: ProgressStation): string {
  const value = progressValue(station);
  if (stationReached(station)) return "text-success";
  if (value > 0) return "text-primary";
  return "text-base-content/35";
}

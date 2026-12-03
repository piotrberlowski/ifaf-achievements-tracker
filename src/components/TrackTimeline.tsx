"use client";

import { stationLabel, type ProgressStation, type StationLevel } from "@/lib/gains/classify";
import { formatShotDate } from "@/lib/gains/format";
import { stationTargetScore, type ProgressTarget, type TargetLevel } from "@/lib/gains/targets";
import { useState, type CSSProperties } from "react";

export function TrackTimeline({
  stations,
  targets,
}: {
  stations: ProgressStation[];
  targets: ProgressTarget[];
}) {
  const [selected, setSelected] = useState(() => currentStationIndex(stations));
  const station = stations[selected];

  return (
    <div className="mt-8 w-full max-w-full">
      <ol className="grid w-full grid-cols-6">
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
          />
        ))}
      </ol>
      {station ? (
        <div className="mt-4 rounded-2xl border border-base-300 bg-base-200 p-4 text-base-content">
          <StationDetail
            station={station}
            surpassed={laterPinIssued(stations, selected)}
            targets={targets}
          />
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
}: {
  afterComplete: boolean;
  beforeComplete: boolean;
  onSelect: () => void;
  selected: boolean;
  showAfter: boolean;
  showBefore: boolean;
  station: ProgressStation;
}) {
  const label = station.level === "start" ? "Start" : stationLabel(station.level);
  return (
    <li className="min-w-0">
      <button
        aria-label={`${label}, ${progressText(station)}`}
        aria-pressed={selected}
        className="flex w-full min-w-0 flex-col items-center"
        onClick={onSelect}
        type="button"
      >
        <span
          className={`max-w-full rounded-full px-0.5 text-center text-[clamp(0.625rem,2.5vw,0.875rem)] leading-tight font-semibold whitespace-nowrap ${selected ? "bg-secondary text-secondary-content" : "text-base-content"}`}
        >
          {label}
        </span>
        <span className="relative mt-2 flex h-12 w-full items-center justify-center sm:h-16">
          {showBefore ? <StationLine complete={beforeComplete} side="left" /> : null}
          {showAfter ? <StationLine complete={afterComplete} side="right" /> : null}
          <span className="relative z-10 rounded-full bg-base-100">
            <StationProgress station={station} />
          </span>
        </span>
      </button>
    </li>
  );
}

function StationLine({ complete, side }: { complete: boolean; side: "left" | "right" }) {
  const place = side === "left" ? "left-0" : "right-0";
  const tone = complete ? "bg-success" : "bg-base-300";
  return <span aria-hidden="true" className={`absolute ${place} h-1 w-1/2 ${tone}`} />;
}

function StationProgress({ station }: { station: ProgressStation }) {
  const value = progressValue(station);
  const label = station.level === "start" ? "Start" : stationLabel(station.level);
  return (
    <div className="inline-grid">
      <div
        aria-hidden="true"
        className="radial-progress col-start-1 row-start-1 text-base-content/20 [--size:2rem] [--thickness:3px] sm:[--size:3.5rem]"
        style={ringStyle(100)}
      />
      <div
        aria-label={`${label}, ${progressText(station)}`}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={value}
        className={`radial-progress col-start-1 row-start-1 [--size:2rem] [--thickness:3px] sm:[--size:3.5rem] ${progressTone(station)}`}
        role="progressbar"
        style={ringStyle(value)}
      >
        <span className="text-[0.65rem] leading-none font-bold text-base-content sm:text-sm">{progressText(station)}</span>
      </div>
    </div>
  );
}

function StationDetail({
  station,
  surpassed,
  targets,
}: {
  station: ProgressStation;
  surpassed: boolean;
  targets: ProgressTarget[];
}) {
  const label = station.level === "start" ? "Start" : stationLabel(station.level);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="font-semibold">{label}</h4>
        {station.confirmation === "issued" ? <span className="badge badge-success badge-sm">Issued</span> : null}
        {station.confirmation === "pending" ? <span className="badge badge-warning badge-sm">Pending</span> : null}
      </div>
      <RoundTargets level={station.level} targets={targets} />
      <StationScores station={station} surpassed={surpassed} />
    </>
  );
}

function RoundTargets({ level, targets }: { level: StationLevel; targets: ProgressTarget[] }) {
  if (level === "start" || targets.length === 0) return null;
  return (
    <ul className="mt-3 flex flex-col gap-1 text-sm">
      {targets.map((target) => (
        <RoundTarget key={target.roundCode} level={level} target={target} />
      ))}
    </ul>
  );
}

function RoundTarget({ level, target }: { level: TargetLevel; target: ProgressTarget }) {
  const score = stationTargetScore(level, target);
  return (
    <li>
      <span className="font-semibold">{target.roundName}</span>
      {score === null ? <span> · No standing record</span> : <span className="font-semibold"> · {score}</span>}
    </li>
  );
}

function StationScores({ station, surpassed }: { station: ProgressStation; surpassed: boolean }) {
  if (station.level === "start") {
    return <p className="mt-1 text-sm">The track begins here.</p>;
  }
  if (surpassed && station.slots.every((slot) => !slot.filled)) {
    return <p className="mt-3 text-sm">Surpassed</p>;
  }
  return (
    <ul className={station.level === "hotshot" ? "mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm" : "mt-3 flex flex-col gap-1 text-sm"}>
      {station.slots.map((slot, index) => (
        <li key={`${station.level}-${index}`}>
          {slot.filled ? <FilledScore score={slot.score} shotOn={slot.shotOn} /> : <span>{surpassed ? "Surpassed" : "Open"}</span>}
        </li>
      ))}
    </ul>
  );
}

function FilledScore({ score, shotOn }: { score: number | null; shotOn: string | null }) {
  return (
    <>
      <span className="font-semibold">{score}</span>
      <span> · {formatShotDate(shotOn)}</span>
    </>
  );
}

function ringStyle(value: number): CSSProperties {
  return { "--value": value } as CSSProperties;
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

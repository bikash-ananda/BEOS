"use client";

import { useEffect, useState } from "react";
import {
  NEPAL_UTC_OFFSET_MINUTES,
  WORK_END_HOUR,
  WORK_START_HOUR,
} from "../config";

export interface PlannerCopy {
  title: string;
  cityLabel: string;
  autoLabel: string;
  yourHours: string;
  ourHours: string;
  shared: string;
  resultSome: string;
  resultNone: string;
  note: string;
}

const CITIES: [string, string][] = [
  ["Dubai", "Asia/Dubai"],
  ["Doha", "Asia/Qatar"],
  ["Riyadh", "Asia/Riyadh"],
  ["Istanbul", "Europe/Istanbul"],
  ["London", "Europe/London"],
  ["Berlin", "Europe/Berlin"],
  ["Paris", "Europe/Paris"],
  ["New York", "America/New_York"],
  ["Chicago", "America/Chicago"],
  ["Los Angeles", "America/Los_Angeles"],
  ["Toronto", "America/Toronto"],
  ["Delhi", "Asia/Kolkata"],
  ["Dhaka", "Asia/Dhaka"],
  ["Singapore", "Asia/Singapore"],
  ["Hong Kong", "Asia/Hong_Kong"],
  ["Tokyo", "Asia/Tokyo"],
  ["Sydney", "Australia/Sydney"],
];

const DAY = 1440;
const START = WORK_START_HOUR * 60;
const END = WORK_END_HOUR * 60;

function offsetMinutes(timeZone: string, at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(at);
  const read = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);
  const asUtc = Date.UTC(
    read("year"),
    read("month") - 1,
    read("day"),
    read("hour"),
    read("minute"),
    read("second"),
  );
  return Math.round((asUtc - Math.floor(at.getTime() / 1000) * 1000) / 60000);
}

const pad = (value: number) => String(value).padStart(2, "0");
const clock = (minutes: number) =>
  `${pad(Math.floor(minutes / 60))}:${pad(Math.round(minutes % 60))}`;

function segments(start: number, length: number): [number, number][] {
  const from = ((start % DAY) + DAY) % DAY;
  const to = from + length;
  return to <= DAY
    ? [[from, to]]
    : [
        [from, DAY],
        [0, to - DAY],
      ];
}

function compute(timeZone: string, now: Date) {
  let offset = NEPAL_UTC_OFFSET_MINUTES;
  try {
    offset = offsetMinutes(timeZone, now);
  } catch {
    // unknown zone: fall back to no shift so the page still renders
  }
  const delta = offset - NEPAL_UTC_OFFSET_MINUTES;
  let best: [number, number] | null = null;
  for (const shift of [-DAY, 0, DAY]) {
    const from = Math.max(START, START + delta + shift);
    const to = Math.min(END, END + delta + shift);
    if (to > from && (!best || to - from > best[1] - best[0])) {
      best = [from, to];
    }
  }
  return {
    overlap: best,
    nepal: segments(START + delta, END - START),
  };
}

const pct = (minutes: number) => `${(minutes / DAY) * 100}%`;

export default function OverlapPlanner({ copy }: { copy: PlannerCopy }) {
  const [now, setNow] = useState<Date | null>(null);
  const [detected, setDetected] = useState<string | null>(null);
  const [choice, setChoice] = useState("auto");

  useEffect(() => {
    setNow(new Date());
    try {
      setDetected(Intl.DateTimeFormat().resolvedOptions().timeZone || null);
    } catch {
      setDetected(null);
    }
  }, []);

  const zone = choice === "auto" ? (detected ?? "Europe/London") : choice;
  const result = now ? compute(zone, now) : null;

  const note = copy.note
    .replace("{start}", pad(WORK_START_HOUR))
    .replace("{end}", pad(WORK_END_HOUR));

  return (
    <aside className="s-planner" aria-label={copy.title}>
      <h2>{copy.title}</h2>
      <label htmlFor="planner-city">{copy.cityLabel}</label>
      <select
        id="planner-city"
        value={choice}
        onChange={(event) => setChoice(event.target.value)}
      >
        <option value="auto">
          {copy.autoLabel}
          {detected ? ` (${detected.replace("_", " ")})` : ""}
        </option>
        {CITIES.map(([name, id]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>

      <div className="s-track" role="img" aria-label={copy.shared}>
        {result && (
          <>
            <span
              className="s-seg s-seg-you"
              style={{ left: pct(START), width: pct(END - START) }}
            />
            {result.nepal.map(([from, to]) => (
              <span
                key={from}
                className="s-seg s-seg-nepal"
                style={{ left: pct(from), width: pct(to - from) }}
              />
            ))}
            {result.overlap && (
              <span
                className="s-seg s-seg-both"
                style={{
                  left: pct(result.overlap[0]),
                  width: pct(result.overlap[1] - result.overlap[0]),
                }}
              />
            )}
          </>
        )}
      </div>
      <div className="s-ticks" aria-hidden="true">
        <span>00</span>
        <span>06</span>
        <span>12</span>
        <span>18</span>
        <span>24</span>
      </div>
      <div className="s-legend">
        <span>
          <i style={{ background: "#bcd0cf" }} />
          {copy.yourHours}
        </span>
        <span>
          <i style={{ background: "var(--lake)" }} />
          {copy.ourHours}
        </span>
        <span>
          <i style={{ background: "var(--marigold)" }} />
          {copy.shared}
        </span>
      </div>

      <p className="s-planner-result" aria-live="polite">
        {!result
          ? "\u00a0"
          : result.overlap
            ? copy.resultSome
                .replace("{from}", clock(result.overlap[0]))
                .replace("{to}", clock(result.overlap[1]))
            : copy.resultNone}
      </p>
      <p className="s-planner-note">{note}</p>
    </aside>
  );
}
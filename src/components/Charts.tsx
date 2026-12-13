import { useState } from "react";

interface SeriesPoint {
  label: string;
  attendance: number | null;
  marks: number | null;
  assignments: number | null;
  isSimulated?: boolean;
}

export function TrendLineChart({
  data,
  height = 240,
  firstSignalIndex = null,
}: {
  data: SeriesPoint[];
  height?: number;
  firstSignalIndex?: number | null;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-sm text-slate-500">
        No longitudinal observations recorded yet.
      </div>
    );
  }

  const width = 640;
  const padLeft = 42;
  const padRight = 24;
  const padTop = 28;
  const padBottom = 36;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getX = (idx: number) =>
    data.length === 1 ? padLeft + plotW / 2 : padLeft + (idx / (data.length - 1)) * plotW;
  const getY = (val: number) => padTop + ((100 - Math.max(0, Math.min(100, val))) / 100) * plotH;

  const buildPath = (key: "attendance" | "marks" | "assignments") => {
    let cmd = "";
    let started = false;
    data.forEach((pt, i) => {
      const v = pt[key];
      if (v === null) {
        started = false;
        return;
      }
      cmd += `${started ? "L" : "M"} ${getX(i).toFixed(1)} ${getY(v).toFixed(1)} `;
      started = true;
    });
    return cmd.trim();
  };

  const yTicks = [100, 75, 50, 25];

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-0.5 bg-blue-600 inline-block" />
            Attendance %
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-0.5 bg-emerald-600 inline-block" />
            Internal Marks
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-0.5 bg-amber-600 inline-block" />
            Assignments %
          </span>
          {firstSignalIndex !== null && (
            <span className="inline-flex items-center gap-1.5 text-red-700 font-medium">
              <span className="w-2.5 h-0.5 border-t border-dashed border-red-600 inline-block" />
              First Threshold Crossed
            </span>
          )}
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="text-xs font-mono tabular-nums text-slate-700">
            {data[hoveredIdx].label}: Att {data[hoveredIdx].attendance ?? "N/A"}% · Marks{" "}
            {data[hoveredIdx].marks ?? "N/A"} · Assign {data[hoveredIdx].assignments ?? "N/A"}%
            {data[hoveredIdx].isSimulated ? " (Simulated)" : ""}
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Academic indicator timeline chart"
      >
        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#E2E8F0"
                strokeDasharray={tick === 75 ? "4 4" : undefined}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[11px] font-mono tabular-nums"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {firstSignalIndex !== null && data[firstSignalIndex] && (
          <g>
            <line
              x1={getX(firstSignalIndex)}
              y1={padTop - 8}
              x2={getX(firstSignalIndex)}
              y2={height - padBottom}
              stroke="#DC2626"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <text
              x={getX(firstSignalIndex)}
              y={padTop - 12}
              textAnchor="middle"
              className="fill-red-700 text-[10px] font-semibold"
            >
              Threshold Met
            </text>
          </g>
        )}

        <path d={buildPath("attendance")} fill="none" stroke="#2563EB" strokeWidth={2.25} />
        <path d={buildPath("marks")} fill="none" stroke="#16A34A" strokeWidth={2.25} />
        <path d={buildPath("assignments")} fill="none" stroke="#D97706" strokeWidth={2.25} />

        {data.map((pt, i) => {
          const x = getX(i);
          return (
            <g
              key={`${pt.label}-${i}`}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <line
                x1={x}
                y1={padTop}
                x2={x}
                y2={height - padBottom}
                stroke={hoveredIdx === i ? "#CBD5E1" : "transparent"}
                strokeWidth={1}
              />
              {pt.attendance !== null && (
                <circle cx={x} cy={getY(pt.attendance)} r={hoveredIdx === i ? 5 : 3.5} fill="#2563EB" />
              )}
              {pt.marks !== null && (
                <circle cx={x} cy={getY(pt.marks)} r={hoveredIdx === i ? 5 : 3.5} fill="#16A34A" />
              )}
              {pt.assignments !== null && (
                <circle cx={x} cy={getY(pt.assignments)} r={hoveredIdx === i ? 5 : 3.5} fill="#D97706" />
              )}
              <text
                x={x}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-500 text-[10px]"
              >
                {pt.label}
              </text>
              <rect x={x - 24} y={padTop} width={48} height={plotH} fill="transparent" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

interface ComparisonItem {
  label: string;
  previous: number | null;
  current: number | null;
  unit: string;
}

export function ComparisonBarChart({ items }: { items: ComparisonItem[] }) {
  const width = 520;
  const height = 220;
  const padLeft = 36;
  const padBottom = 36;
  const padTop = 22;
  const plotH = height - padTop - padBottom;
  const groupW = (width - padLeft - 24) / items.length;

  return (
    <div className="w-full">
      <div className="flex items-center gap-5 text-xs text-slate-600 mb-3">
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 bg-slate-300 inline-block rounded-xs" />
          Previous Observation
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 bg-blue-600 inline-block rounded-xs" />
          Current Observation
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="Previous versus current metrics comparison">
        {[100, 75, 50, 25, 0].map((tick) => {
          const y = padTop + ((100 - tick) / 100) * plotH;
          return (
            <g key={tick}>
              <line x1={padLeft} y1={y} x2={width - 12} y2={y} stroke="#E2E8F0" />
              <text x={padLeft - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[11px] font-mono">
                {tick}
              </text>
            </g>
          );
        })}

        {items.map((item, idx) => {
          const centerX = padLeft + idx * groupW + groupW / 2;
          const barW = 28;
          const prevVal = item.previous ?? 0;
          const currVal = item.current ?? 0;
          const prevH = item.previous !== null ? (Math.min(100, prevVal) / 100) * plotH : 0;
          const currH = item.current !== null ? (Math.min(100, currVal) / 100) * plotH : 0;
          const prevY = padTop + plotH - prevH;
          const currY = padTop + plotH - currH;
          const dropped = item.previous !== null && item.current !== null && item.current < item.previous;

          return (
            <g key={item.label}>
              <rect x={centerX - barW - 4} y={prevY} width={barW} height={prevH} rx={3} fill="#CBD5E1" />
              <text
                x={centerX - barW / 2 - 4}
                y={prevY - 5}
                textAnchor="middle"
                className="fill-slate-600 text-[11px] font-mono tabular-nums"
              >
                {item.previous !== null ? `${item.previous}${item.unit}` : "N/A"}
              </text>

              <rect
                x={centerX + 4}
                y={currY}
                width={barW}
                height={currH}
                rx={3}
                fill={dropped ? "#DC2626" : "#2563EB"}
              />
              <text
                x={centerX + barW / 2 + 4}
                y={currY - 5}
                textAnchor="middle"
                className={`text-[11px] font-mono tabular-nums font-semibold ${
                  dropped ? "fill-red-600" : "fill-blue-700"
                }`}
              >
                {item.current !== null ? `${item.current}${item.unit}` : "N/A"}
              </text>

              <text x={centerX} y={height - 10} textAnchor="middle" className="fill-slate-600 text-[12px] font-medium">
                {item.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function HorizontalMetricBars({
  rows,
}: {
  rows: Array<{ label: string; value: number; max?: number; subtext: string; tone?: "blue" | "amber" | "red" | "emerald" | "indigo" }>;
}) {
  const toneClass = {
    blue: "bg-blue-600",
    indigo: "bg-indigo-600",
    amber: "bg-amber-500",
    red: "bg-red-600",
    emerald: "bg-emerald-600",
  };

  return (
    <div className="space-y-4">
      {rows.map((row) => {
        const pct = Math.min(100, Math.round((row.value / (row.max ?? 100)) * 100));
        return (
          <div key={row.label}>
            <div className="flex items-baseline justify-between text-sm mb-1.5">
              <span className="font-medium text-slate-800">{row.label}</span>
              <span className="text-xs font-mono tabular-nums text-slate-600">{row.subtext}</span>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-sm overflow-hidden">
              <div
                className={`h-full ${toneClass[row.tone ?? "blue"]} transition-all duration-300`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

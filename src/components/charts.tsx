// 통계용 간단한 그래프 (외부 라이브러리 없이 SVG·CSS). 색은 KRDS 토큰.
// 모든 그래프는 숫자를 글자로도 보여 주고(색에만 의존하지 않음), 가려진 칸(null)은 빗금과 "5명 미만"으로 표시한다.
import type { ReactNode } from "react";

export const SERIES_COLORS = ["#256ef4", "#9e6a00", "#228738", "#d63d4a"];
export const SERIES_COLORS_SOFT = ["#d8e5fd", "#ffe0a3", "#d8eedd", "#f5d6d9"];

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="legend">
      {items.map((i) => (
        <li key={i.label}>
          <span className="swatch" style={{ background: i.color }} />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

/** 가로 막대. value가 null이면 가려진 칸. */
export function HBar({ label, value, max, color = SERIES_COLORS[0], suffix = "명", hiddenText = "5명 미만" }: {
  label: ReactNode;
  value: number | null;
  max: number;
  color?: string;
  suffix?: string;
  hiddenText?: string;
}) {
  return (
    <div className="bar-row">
      <span>{label}</span>
      <span className="bar" aria-hidden="true">
        {value === null ? <span className="hatch" style={{ width: "100%" }} /> : <span style={{ width: `${max ? (value / max) * 100 : 0}%`, background: color }} />}
      </span>
      <strong>{value === null ? <span className="muted small">{hiddenText}</span> : `${value}${suffix}`}</strong>
    </div>
  );
}

export interface LinePoint {
  label: string;
  value: number | null;
}
export interface LineSeries {
  name: string;
  color: string;
  points: LinePoint[];
}

/** 꺾은선. 가려진 점(null)은 그리지 않고 선을 끊는다. */
export function LineChart({ series, max, height = 220 }: { series: LineSeries[]; max: number; height?: number }) {
  const W = 640;
  const pad = { l: 36, r: 16, t: 12, b: 32 };
  const n = series[0]?.points.length ?? 0;
  const top = Math.max(max, 1);
  const x = (i: number) => pad.l + (n <= 1 ? (W - pad.l - pad.r) / 2 : (i * (W - pad.l - pad.r)) / (n - 1));
  const y = (v: number) => pad.t + (height - pad.t - pad.b) * (1 - v / top);
  const ticks = [0, Math.ceil(top / 2), top].filter((v, i, a) => a.indexOf(v) === i);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${height}`} role="img" aria-label="월별 추이 꺾은선 그래프">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#e6e8ea" />
          <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill="#58616a">
            {t}
          </text>
        </g>
      ))}
      {series[0]?.points.map((p, i) => (
        <text key={p.label} x={x(i)} y={height - 8} textAnchor="middle" fontSize="12" fill="#464c53">
          {p.label}
        </text>
      ))}
      {series.map((s) => {
        const segs: string[] = [];
        let cur = "";
        s.points.forEach((p, i) => {
          if (p.value === null) {
            if (cur) segs.push(cur);
            cur = "";
          } else cur += `${cur ? "L" : "M"}${x(i)},${y(p.value)} `;
        });
        if (cur) segs.push(cur);
        return (
          <g key={s.name}>
            {segs.map((d, k) => (
              <path key={k} d={d} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" />
            ))}
            {s.points.map((p, i) =>
              p.value === null ? null : (
                <g key={i}>
                  <circle cx={x(i)} cy={y(p.value)} r="4.5" fill="#fff" stroke={s.color} strokeWidth="2.5" />
                  <text x={x(i)} y={y(p.value) - 10} textAnchor="middle" fontSize="12" fontWeight="700" fill={s.color}>
                    {p.value}
                  </text>
                </g>
              ),
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** 한 줄 누적 막대 (예: 켜진 학생 중 맞음/아님/답 없음) */
export function StackBar({ label, parts }: { label: ReactNode; parts: { value: number; color: string; name: string }[] }) {
  const sum = parts.reduce((n, p) => n + p.value, 0);
  return (
    <div className="bar-row stack">
      <span>{label}</span>
      <span className="bar" role="img" aria-label={parts.map((p) => `${p.name} ${p.value}명`).join(", ")}>
        {parts.map((p) =>
          p.value > 0 ? <span key={p.name} className="seg" style={{ width: `${(p.value / Math.max(sum, 1)) * 100}%`, background: p.color }} /> : null,
        )}
      </span>
      <strong className="small">{parts.map((p) => `${p.name} ${p.value}`).join(" · ")}</strong>
    </div>
  );
}

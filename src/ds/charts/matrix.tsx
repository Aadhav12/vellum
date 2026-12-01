import { useMemo, useState, type ReactNode } from 'react';
import { ChartFrame, fmt, seriesColor, useChart } from './core';
import { addDays, day0, iso } from '../dates';

interface Common { title?: ReactNode; subtitle?: ReactNode; height?: number; className?: string; footer?: ReactNode }

/** Sequential ramp: one hue (the current accent), light → dark, step 0..1. */
export const ramp = (t: number) => `color-mix(in oklab, var(--accent-ink) ${Math.round(8 + t * 92)}%, var(--paper))`;
function RampLegend({ min, max }: { min: number; max: number }) {
  return <div className="c-ramp"><span>{fmt(min, true)}</span><i /><span>{fmt(max, true)}</span></div>;
}

/* ==================================================================== Heatmap */
export function Heatmap({ rows, cols, values, title, subtitle, className, footer, cell = 38, unit = '' }: Common & { rows: string[]; cols: string[]; values: number[][]; cell?: number; unit?: string }) {
  const { setTip, rel, box } = useChart(rows.length * (cell + 2) + 34);
  const flat = values.flat(); const lo = Math.min(...flat), hi = Math.max(...flat);
  const lw = Math.max(...rows.map((r) => r.length)) * 7 + 10;
  const [hov, setHov] = useState<string | null>(null);
  return (
    <ChartFrame title={title} subtitle={subtitle} className={className} footer={footer} legend={<RampLegend min={lo} max={hi} />}
      table={{ columns: ['', ...cols], rows: rows.map((r, i) => [r, ...values[i]]) }}>
      {box(
        <div className="c-heat" style={{ gridTemplateColumns: `${lw}px repeat(${cols.length}, minmax(0, 1fr))` }}>
          <span />{cols.map((c) => <span key={c} className="c-tick c-heat__c">{c}</span>)}
          {rows.map((r, ri) => (
            <div key={r} style={{ display: 'contents' }}>
              <span className="c-tick c-heat__r">{r}</span>
              {values[ri].map((v, ci) => {
                const t = (v - lo) / (hi - lo || 1); const key = ri + '|' + ci;
                return <button key={ci} type="button" className="c-cell" style={{ height: cell, background: ramp(t), color: t > 0.55 ? '#fff' : 'var(--ink)', opacity: hov && hov !== key ? 0.6 : 1, animationDelay: `${(ri + ci) * 20}ms` }}
                  onPointerMove={(e) => { const [mx, my] = rel(e); setHov(key); setTip({ x: mx, y: my - 16, title: `${r} · ${cols[ci]}`, rows: [{ color: ramp(t), name: '', value: fmt(v) + unit }] }); }} onPointerLeave={() => setHov(null)} onFocus={() => setHov(key)} onBlur={() => setHov(null)} aria-label={`${r}, ${cols[ci]}: ${v}`}>{cell >= 34 && <span>{fmt(v, true)}</span>}</button>;
              })}
            </div>
          ))}
        </div>
      )}
    </ChartFrame>
  );
}

/* ========================================================== Calendar heatmap */
export function CalendarHeatmap({ data, weeks = 26, title, subtitle, className, footer, unit = 'words' }: Common & { data: Record<string, number>; weeks?: number; unit?: string }) {
  const { setTip, rel, box } = useChart(7 * 16 + 30);
  const today = day0(new Date());
  const start = addDays(today, -(weeks * 7 - 1) - ((today.getDay() + 6) % 7));
  const days = useMemo(() => Array.from({ length: weeks * 7 + 7 }, (_, i) => addDays(start, i)).filter((d) => d <= today), [weeks]); // eslint-disable-line
  const vals = Object.values(data); const hi = Math.max(1, ...vals);
  const months = days.filter((d, i) => d.getDate() <= 7 && ((d.getDay() + 6) % 7 === 0 || i === 0)).map((d) => ({ d, col: Math.floor(days.indexOf(d) / 7) }));
  return (
    <ChartFrame title={title} subtitle={subtitle} className={className} footer={footer} legend={<RampLegend min={0} max={hi} />}
      table={{ columns: ['Date', unit], rows: days.filter((d) => data[iso(d)]).map((d) => [iso(d), data[iso(d)]]) }}>
      {box(
        <div className="c-cal">
          <div className="c-cal__m">{months.map((m) => <span key={iso(m.d)} className="c-tick" style={{ gridColumn: m.col + 1 }}>{m.d.toLocaleString('en', { month: 'short' })}</span>)}</div>
          <div className="c-cal__grid" style={{ gridTemplateColumns: `repeat(${Math.ceil(days.length / 7)}, 1fr)` }}>
            {days.map((d, i) => { const v = data[iso(d)] ?? 0; return <i key={i} className="c-cal__d" data-zero={!v || undefined} style={{ gridColumn: Math.floor(i / 7) + 1, gridRow: (i % 7) + 1, background: v ? ramp(v / hi) : undefined, animationDelay: `${Math.floor(i / 7) * 14}ms` }}
              onPointerMove={(e) => { const [mx, my] = rel(e); setTip({ x: mx, y: my - 14, title: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }), rows: [{ color: v ? ramp(v / hi) : 'var(--g-200)', name: unit, value: fmt(v) }] }); }} />; })}
          </div>
        </div>
      )}
    </ChartFrame>
  );
}

/* ==================================================================== Treemap */
interface TNode { name: string; value: number }
function squarify(items: TNode[], x: number, y: number, w: number, h: number) {
  const out: Array<TNode & { x: number; y: number; w: number; h: number }> = []; const total = items.reduce((a, b) => a + b.value, 0);
  const sorted = [...items].sort((a, b) => b.value - a.value); let rest = sorted.slice(); let rect = { x, y, w, h }; let remain = total;
  const worst = (row: TNode[], side: number, scale: number) => { const s = row.reduce((a, b) => a + b.value, 0) * scale; const mx = Math.max(...row.map((r) => r.value * scale)), mn = Math.min(...row.map((r) => r.value * scale)); return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn)); };
  while (rest.length) {
    const side = Math.min(rect.w, rect.h), scale = (rect.w * rect.h) / remain; let row = [rest[0]]; let i = 1;
    while (i < rest.length && worst([...row, rest[i]], side, scale) <= worst(row, side, scale)) row.push(rest[i++]);
    const rs = row.reduce((a, b) => a + b.value, 0) * scale; const thick = rs / side; let off = 0;
    row.forEach((it) => { const len = (it.value * scale) / thick; out.push(rect.w >= rect.h ? { ...it, x: rect.x, y: rect.y + off, w: thick, h: len } : { ...it, x: rect.x + off, y: rect.y, w: len, h: thick }); off += len; });
    if (rect.w >= rect.h) rect = { x: rect.x + thick, y: rect.y, w: rect.w - thick, h: rect.h }; else rect = { x: rect.x, y: rect.y + thick, w: rect.w, h: rect.h - thick };
    remain -= row.reduce((a, b) => a + b.value, 0); rest = rest.slice(row.length);
  }
  return out;
}
export function Treemap({ data, title, subtitle, height = 300, className, footer }: Common & { data: TNode[] }) {
  const { width, setTip, rel, box } = useChart(height);
  const [hov, setHov] = useState<string | null>(null);
  const total = data.reduce((a, b) => a + b.value, 0);
  const cells = useMemo(() => (width ? squarify(data, 0, 0, width, height) : []), [data, width, height]);
  const order = [...data].sort((a, b) => b.value - a.value).map((d) => d.name);
  return (
    <ChartFrame title={title} subtitle={subtitle} className={className} footer={footer} table={{ columns: ['Name', 'Value', 'Share'], rows: data.map((d) => [d.name, d.value, `${((d.value / total) * 100).toFixed(1)}%`]) }}>
      {box(
        <svg width={width} height={height} className="c-svg">
          {cells.map((c, i) => { const col = seriesColor(order.indexOf(c.name)); const fits = c.w > 70 && c.h > 40; return (
            <g key={c.name} style={{ opacity: hov && hov !== c.name ? 0.6 : 1, transition: 'opacity var(--d2)' }} onPointerMove={(e) => { const [mx, my] = rel(e); setHov(c.name); setTip({ x: mx, y: my - 14, title: c.name, rows: [{ color: col, name: 'value', value: fmt(c.value) }, { name: 'share', value: ((c.value / total) * 100).toFixed(1) + '%' }] }); }} onPointerLeave={() => setHov(null)}>
              <rect className="c-tm" x={c.x + 1} y={c.y + 1} width={Math.max(0, c.w - 2)} height={Math.max(0, c.h - 2)} rx={4} fill={col} style={{ animationDelay: `${i * 40}ms` }} />
              {fits && <><text className="c-tmlabel" x={c.x + 10} y={c.y + 22}>{c.name}</text><text className="c-tmlabel c-tmlabel--s" x={c.x + 10} y={c.y + 38}>{fmt(c.value, true)}</text></>}
            </g>); })}
        </svg>
      )}
    </ChartFrame>
  );
}

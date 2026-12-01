import { useState, type ReactNode } from 'react';
import { ChartFrame, Legend, arcPath, fmt, linePath, niceTicks, seriesColor, useChart, type Series } from './core';

interface Common { title?: ReactNode; subtitle?: ReactNode; height?: number; className?: string; footer?: ReactNode }
export interface Slice { name: string; value: number; color?: string }
const sc = (s: { color?: string }, i: number) => s.color ?? seriesColor(i);

/* ================================================================ Pie / Donut */
export function PieChart({ data, donut, center, title, subtitle, height = 280, className, footer, unit = '' }: Common & { data: Slice[]; donut?: boolean; center?: ReactNode; unit?: string }) {
  const { width, setTip, rel, box } = useChart(height);
  const [hov, setHov] = useState<string | null>(null);
  const total = data.reduce((a, b) => a + b.value, 0) || 1;
  const R = Math.min(width, height) / 2 - 14, cx0 = width / 2, cy0 = height / 2, r0 = donut ? R * 0.62 : 0;
  let a = -Math.PI / 2;
  const arcs = data.map((d, i) => { const span = (d.value / total) * Math.PI * 2; const o = { d, i, a0: a, a1: a + span, mid: a + span / 2 }; a += span; return o; });
  return (
    <ChartFrame title={title} subtitle={subtitle} className={className} footer={footer}
      legend={<Legend items={data.map((d, i) => ({ name: d.name, color: sc(d, i), value: `${Math.round((d.value / total) * 100)}%` }))} />}
      table={{ columns: ['Slice', 'Value', 'Share'], rows: data.map((d) => [d.name, d.value, `${((d.value / total) * 100).toFixed(1)}%`]) }}>
      {box(
        <svg width={width} height={height} className="c-svg" role="img" aria-label={typeof title === 'string' ? title : 'Pie chart'}>
          {arcs.map(({ d, i, a0, a1, mid }) => {
            const on = hov === d.name; const dx = on ? Math.cos(mid) * 6 : 0, dy = on ? Math.sin(mid) * 6 : 0;
            return <path key={d.name} className="c-slice" d={arcPath(cx0, cy0, r0, R, a0, a1 - 0.0001)} fill={sc(d, i)} transform={`translate(${dx} ${dy})`} style={{ animationDelay: `${i * 70}ms`, opacity: hov && !on ? 0.55 : 1 }}
              onPointerMove={(e) => { const [mx, my] = rel(e); setHov(d.name); setTip({ x: mx, y: my - 14, rows: [{ color: sc(d, i), name: d.name, value: fmt(d.value) + unit }, { name: 'share', value: ((d.value / total) * 100).toFixed(1) + '%' }] }); }} onPointerLeave={() => setHov(null)} />;
          })}
          {donut && <foreignObject x={cx0 - R * 0.55} y={cy0 - R * 0.4} width={R * 1.1} height={R * 0.8}><div className="c-center">{center ?? <><b>{fmt(total, true)}</b><span>total</span></>}</div></foreignObject>}
        </svg>
      )}
    </ChartFrame>
  );
}
export const DonutChart = (p: Parameters<typeof PieChart>[0]) => <PieChart donut {...p} />;

/* ================================================================= Radar */
export function RadarChart({ axes, series, max, title, subtitle, height = 320, className, footer }: Common & { axes: string[]; series: Series[]; max?: number }) {
  const { width, setTip, rel, box } = useChart(height);
  const [hov, setHov] = useState<string | null>(null);
  const R = Math.min(width, height) / 2 - 40, cx0 = width / 2, cy0 = height / 2, n = axes.length;
  const top = max ?? niceTicks(0, Math.max(...series.flatMap((s) => s.data)), 4).slice(-1)[0];
  const ang = (i: number) => -Math.PI / 2 + (i / n) * Math.PI * 2;
  const pt = (i: number, v: number): [number, number] => [cx0 + Math.cos(ang(i)) * R * (v / top), cy0 + Math.sin(ang(i)) * R * (v / top)];
  return (
    <ChartFrame title={title} subtitle={subtitle} className={className} footer={footer}
      legend={series.length > 1 ? <Legend shape="line" items={series.map((s, i) => ({ name: s.name, color: sc(s, i) }))} /> : undefined}
      table={{ columns: ['', ...series.map((s) => s.name)], rows: axes.map((a, k) => [a, ...series.map((s) => s.data[k])]) }}>
      {box(
        <svg width={width} height={height} className="c-svg">
          {[0.25, 0.5, 0.75, 1].map((f) => <polygon key={f} className="c-grid" fill="none" points={axes.map((_, i) => pt(i, top * f).join(',')).join(' ')} />)}
          {axes.map((a, i) => { const [x, y] = pt(i, top * 1.14); return <g key={a}><line className="c-grid" x1={cx0} y1={cy0} x2={pt(i, top)[0]} y2={pt(i, top)[1]} /><text className="c-tick" x={x} y={y} dy="0.32em" textAnchor={Math.abs(x - cx0) < 6 ? 'middle' : x > cx0 ? 'start' : 'end'}>{a}</text></g>; })}
          {series.map((s, si) => {
            const pts = s.data.map((v, i) => pt(i, v)); const on = hov === s.name; const c = sc(s, si);
            return (
              <g key={s.name} style={{ opacity: hov && !on ? 0.35 : 1, transition: 'opacity var(--d2)' }} onPointerMove={(e) => { const [mx, my] = rel(e); setHov(s.name); setTip({ x: mx, y: my - 14, title: s.name, rows: axes.map((a, k) => ({ name: a, value: fmt(s.data[k]) })) }); }} onPointerLeave={() => setHov(null)}>
                <polygon className="c-radar" points={pts.map((p) => p.join(',')).join(' ')} fill={c} stroke={c} style={{ animationDelay: `${si * 100}ms` }} />
                {pts.map((p, i) => <rect key={i} className="c-dot" x={p[0] - 3.5} y={p[1] - 3.5} width={7} height={7} fill={c} />)}
              </g>
            );
          })}
        </svg>
      )}
    </ChartFrame>
  );
}

/* ================================================================== Gauge */
export function Gauge({ value, min = 0, max = 100, bands, label, format = (n: number) => fmt(n), size = 220 }: { value: number; min?: number; max?: number; bands?: Array<{ to: number; color: string }>; label?: ReactNode; format?: (n: number) => string; size?: number }) {
  const f = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const R = size / 2 - 10, cx0 = size / 2, cy0 = size / 2 + 4, a0 = Math.PI, th = 12;
  const bandList = bands ?? [{ to: max, color: 'var(--accent)' }];
  const cur = bandList.find((b) => value <= b.to) ?? bandList[bandList.length - 1];
  const needle = a0 + f * Math.PI;
  let prev = min;
  return (
    <div className="c-gauge" style={{ width: size }} role="meter" aria-valuenow={value} aria-valuemin={min} aria-valuemax={max}>
      <svg width={size} height={size / 2 + 22}>
        <path d={arcPath(cx0, cy0, R - th, R, a0, a0 + Math.PI - 0.0001)} fill="var(--g-100)" />
        {bandList.map((b, i) => { const s = (prev - min) / (max - min), e = (b.to - min) / (max - min); prev = b.to; if (s >= f) return null; return <path key={i} className="c-gauge__arc" d={arcPath(cx0, cy0, R - th, R, a0 + s * Math.PI, a0 + Math.min(e, f) * Math.PI - 0.0001)} fill={b.color} />; })}
        <g className="c-needle" style={{ transform: `rotate(${(needle - Math.PI) * (180 / Math.PI) + 180}deg)`, transformOrigin: `${cx0}px ${cy0}px` }}>
          <line x1={cx0 + (R - th - 14)} y1={cy0} x2={cx0 + R + 4} y2={cy0} stroke="var(--ink)" strokeWidth={2} /></g>
        <text className="c-tick" x={cx0 - R + th / 2} y={cy0 + 16} textAnchor="middle">{min}</text><text className="c-tick" x={cx0 + R - th / 2} y={cy0 + 16} textAnchor="middle">{max}</text>
      </svg>
      <div className="c-gauge__v"><b style={{ color: 'var(--ink)' }}>{format(value)}</b>{label && <span>{label}</span>}<i style={{ background: cur.color }} /></div>
    </div>
  );
}

/* ============================================================ Radial progress */
export function RadialProgress({ value, max = 100, size = 120, stroke = 10, label, color = 'var(--accent)' }: { value: number; max?: number; size?: number; stroke?: number; label?: ReactNode; color?: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, f = Math.min(1, value / max);
  return (
    <div className="c-ring" style={{ width: size, height: size }} role="progressbar" aria-valuenow={value} aria-valuemax={max}>
      <svg width={size} height={size}><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--g-100)" strokeWidth={stroke} />
        <circle className="c-ring__arc" cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeDasharray={c} strokeDashoffset={c * (1 - f)} transform={`rotate(-90 ${size / 2} ${size / 2})`} /></svg>
      <div><b>{Math.round(f * 100)}%</b>{label && <span>{label}</span>}</div>
    </div>
  );
}

/* ==================================================================== Funnel */
export function FunnelChart({ stages, title, subtitle, className, footer }: Common & { stages: Array<{ name: string; value: number }> }) {
  const { setTip, rel, box } = useChart(Math.max(200, stages.length * 52 + 12));
  const top = stages[0]?.value || 1;
  return (
    <ChartFrame title={title} subtitle={subtitle} className={className} footer={footer} table={{ columns: ['Stage', 'Value', 'Of first', 'Of previous'], rows: stages.map((s, i) => [s.name, s.value, `${((s.value / top) * 100).toFixed(1)}%`, i ? `${((s.value / stages[i - 1].value) * 100).toFixed(1)}%` : '—']) }}>
      {box(
        <div className="c-funnel">
          {stages.map((s, i) => (
            <div key={s.name} className="c-funnel__row" onPointerMove={(e) => { const [mx, my] = rel(e); setTip({ x: mx, y: my - 12, title: s.name, rows: [{ name: 'count', value: fmt(s.value) }, { name: 'of first', value: ((s.value / top) * 100).toFixed(1) + '%' }, ...(i ? [{ name: 'of previous', value: ((s.value / stages[i - 1].value) * 100).toFixed(1) + '%' }] : [])] }); }}>
              <span className="c-funnel__n">{s.name}</span>
              <div className="c-funnel__track"><i style={{ width: (s.value / top) * 100 + '%', background: seriesColor(0), animationDelay: `${i * 80}ms`, opacity: 1 - i * 0.14 }} /></div>
              <b>{fmt(s.value, true)}</b><em>{i ? `−${(100 - (s.value / stages[i - 1].value) * 100).toFixed(0)}%` : ''}</em>
            </div>
          ))}
        </div>
      )}
    </ChartFrame>
  );
}
export { linePath };

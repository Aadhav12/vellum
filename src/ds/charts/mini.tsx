import { useState, type ReactNode } from 'react';
import { cx } from '../utils';
import { Icon } from '../Icon';
import { Legend, fmt, linePath, linear, seriesColor } from './core';

/* ================================================================== Sparkline */
export function Sparkline({ data, width = 120, height = 32, bars, color = 'var(--accent)', area = true }: { data: number[]; width?: number; height?: number; bars?: boolean; color?: string; area?: boolean }) {
  const lo = Math.min(...data), hi = Math.max(...data), p = 4;
  const y = linear(lo, hi, height - p, p), n = data.length;
  const x = (i: number) => p + (i / (n - 1 || 1)) * (width - p * 2);
  const pts = data.map((v, i) => [x(i), y(v)] as [number, number]);
  const [h, setH] = useState<number | null>(null);
  return (
    <svg className="c-spark" width={width} height={height} role="img" aria-label={`Trend: ${data.join(', ')}`} onPointerLeave={() => setH(null)} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setH(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left - p) / (width - p * 2)) * (n - 1))))); }}>
      {bars ? data.map((v, i) => { const bw = Math.max(2, (width - p * 2) / n - 2); return <rect key={i} className="c-bar c-bar--v" x={x(i) - bw / 2} y={y(v)} width={bw} height={height - p - y(v)} fill={i === n - 1 || h === i ? color : 'var(--g-300)'} />; }) : (
        <>
          {area && <path d={linePath(pts) + `L${pts[n - 1][0]} ${height}L${pts[0][0]} ${height}Z`} fill={color} opacity={0.1} />}
          <path className="c-line" pathLength={1} d={linePath(pts)} stroke={color} />
          <rect className="c-dot" x={pts[h ?? n - 1][0] - 3.5} y={pts[h ?? n - 1][1] - 3.5} width={7} height={7} fill={color} />
        </>)}
      {h !== null && <title>{fmt(data[h])}</title>}
    </svg>
  );
}

/* ===================================================================== Bullet */
export function BulletChart({ label, value, target, ranges, max, format = (n: number) => fmt(n) }: { label: ReactNode; value: number; target?: number; ranges?: number[]; max?: number; format?: (n: number) => string }) {
  const top = max ?? Math.max(value, target ?? 0, ...(ranges ?? [])) * 1.1;
  const pc = (n: number) => (n / top) * 100 + '%';
  return (
    <div className="c-bullet">
      <div className="c-bullet__h"><span>{label}</span><b>{format(value)}</b></div>
      <div className="c-bullet__bar" role="img" aria-label={`${format(value)}${target ? ` of target ${format(target)}` : ''}`}>
        {(ranges ?? []).slice().sort((a, b) => b - a).map((r, i, a) => <i key={r} className="c-bullet__r" style={{ width: pc(r), background: `color-mix(in oklab, var(--ink) ${(a.length - i) * 5}%, var(--paper))` }} />)}
        <i className="c-bullet__v" style={{ width: pc(value) }} />
        {target != null && <i className="c-bullet__t" style={{ left: pc(target) }} title={`Target ${format(target)}`} />}
      </div>
    </div>
  );
}

/* ============================================================== Segmented bar */
export function SegmentedBar({ parts, tall, format = (n: number) => fmt(n, true) }: { parts: Array<{ name: string; value: number; color?: string }>; tall?: boolean; format?: (n: number) => string }) {
  const total = parts.reduce((a, b) => a + b.value, 0) || 1;
  const [hov, setHov] = useState<string | null>(null);
  return (
    <div>
      <div className={cx('c-seg', tall && 'c-seg--tall')} role="img" aria-label={parts.map((p) => `${p.name} ${format(p.value)}`).join(', ')}>
        {parts.filter((p) => p.value > 0).map((p, i) => { const pct = (p.value / total) * 100; return (
          <i key={p.name} title={`${p.name}: ${format(p.value)} (${pct.toFixed(0)}%)`} tabIndex={0} style={{ width: pct + '%', background: p.color ?? seriesColor(i), opacity: hov && hov !== p.name ? 0.55 : 1 }} onPointerEnter={() => setHov(p.name)} onPointerLeave={() => setHov(null)} onFocus={() => setHov(p.name)} onBlur={() => setHov(null)}>
            {tall && pct > 12 && <span>{Math.round(pct)}%</span>}</i>); })}
      </div>
      <div style={{ marginTop: 10 }}><Legend items={parts.map((p, i) => ({ name: p.name, color: p.color ?? seriesColor(i), value: format(p.value) }))} /></div>
    </div>
  );
}

/* =================================================================== StatTile */
export function StatTile({ label, value, delta, up, goodUp = true, trend, hint }: { label: ReactNode; value: ReactNode; delta?: string; up?: boolean; goodUp?: boolean; trend?: number[]; hint?: ReactNode }) {
  const good = up === undefined ? undefined : up === goodUp;
  return (
    <div className="c-tile">
      <span className="v-label">{label}</span>
      <div className="c-tile__v"><b>{value}</b>{delta && <span className={cx('c-delta', good === true && 'is-good', good === false && 'is-bad')}><Icon name={up ? 'arrowUp' : 'arrowDown'} size={11} />{delta}</span>}</div>
      <div className="c-tile__f">{hint && <span>{hint}</span>}{trend && <Sparkline data={trend} width={96} height={28} />}</div>
    </div>
  );
}

/* ================================================================ Rank list */
export function RankList({ items, format = (n: number) => fmt(n) }: { items: Array<{ name: string; value: number }>; format?: (n: number) => string }) {
  const hi = Math.max(...items.map((i) => i.value));
  return <ol className="c-rank">{items.map((it, i) => <li key={it.name}><span className="c-rank__n">{i + 1}</span><span className="c-rank__l">{it.name}</span><div className="c-rank__b"><i style={{ width: (it.value / hi) * 100 + '%', animationDelay: `${i * 60}ms` }} /></div><b>{format(it.value)}</b></li>)}</ol>;
}

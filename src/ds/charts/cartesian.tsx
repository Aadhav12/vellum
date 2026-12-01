import { useMemo, useState } from 'react';
import { cx } from '../utils';
import { ChartFrame, Legend, barPath, fmt, linePath, linear, niceDomain, niceTicks, seriesColor, useChart, type Series } from './core';

interface Common { title?: React.ReactNode; subtitle?: React.ReactNode; height?: number; className?: string; yFormat?: (n: number) => string; legend?: boolean; footer?: React.ReactNode }
const M = { t: 14, r: 16, b: 30, l: 46 };
const colorOf = (s: Series, i: number) => s.color ?? seriesColor(i);

/** Evenly thin the x labels so they never collide. */
function xLabelStep(n: number, plotW: number, longest: number) { const per = Math.max(28, longest * 6.4 + 14); return Math.max(1, Math.ceil((n * per) / plotW)); }

function YGrid({ ticks, y, w, fmtY, left = M.l }: { ticks: number[]; y: (v: number) => number; w: number; fmtY: (n: number) => string; left?: number }) {
  return <g>{ticks.map((t) => <g key={t}><line className="c-grid" x1={left} x2={left + w} y1={y(t)} y2={y(t)} /><text className="c-tick" x={left - 8} y={y(t)} dy="0.32em" textAnchor="end">{fmtY(t)}</text></g>)}</g>;
}

/* =================================================================== Line / Area */
export interface LineChartProps extends Common { x: string[]; series: Series[]; area?: boolean; stacked?: boolean; smooth?: boolean; endLabels?: boolean; xTitle?: string }
export function LineChart({ x, series, area, stacked, smooth, endLabels, title, subtitle, height = 280, className, yFormat = (n) => fmt(n, true), legend = true, footer }: LineChartProps) {
  const [hidden, setHidden] = useState<string[]>([]);
  const [hi, setHi] = useState<number | null>(null);
  const { width, setTip, rel, box } = useChart(height);
  const vis = series.map((s, i) => ({ s, i })).filter(({ s }) => !hidden.includes(s.name));
  const n = x.length;
  const R = endLabels ? 96 : M.r;
  const iw = Math.max(0, width - M.l - R), ih = height - M.t - M.b;
  const stackedVals = useMemo(() => {
    if (!stacked) return null; const acc = new Array(n).fill(0);
    return vis.map(({ s }) => s.data.map((v, k) => [acc[k], (acc[k] += v)] as [number, number]));
  }, [stacked, vis.map((v) => v.s.name).join(), n]); // eslint-disable-line
  const all = stackedVals ? stackedVals.flat().flat() : vis.flatMap(({ s }) => s.data);
  const [d0, d1] = niceDomain(area || stacked ? Math.min(0, ...all) : Math.min(...all, Infinity) , Math.max(...all, -Infinity), 5);
  const y = linear(d0, d1, M.t + ih, M.t);
  const px = (k: number) => M.l + (n === 1 ? iw / 2 : (k / (n - 1)) * iw);
  const ticks = niceTicks(d0, d1, 5);
  const step = xLabelStep(n, iw, Math.max(...x.map((l) => l.length)));
  const move = (e: React.PointerEvent) => {
    const [mx, my] = rel(e); const k = Math.max(0, Math.min(n - 1, Math.round(((mx - M.l) / iw) * (n - 1))));
    setHi(k);
    setTip({ x: px(k), y: Math.max(8, my - 20), title: x[k], rows: vis.map(({ s, i }) => ({ color: colorOf(s, i), line: true, name: s.name, value: fmt(s.data[k]) })) });
  };
  const tableCols = ['', ...series.map((s) => s.name)];
  return (
    <ChartFrame title={title} subtitle={subtitle} className={className} footer={footer}
      legend={legend && series.length > 1 ? <Legend shape="line" hidden={hidden} onToggle={(nm) => setHidden((h) => (h.includes(nm) ? h.filter((v) => v !== nm) : [...h, nm]))} items={series.map((s, i) => ({ name: s.name, color: colorOf(s, i) }))} /> : undefined}
      table={{ columns: tableCols, rows: x.map((l, k) => [l, ...series.map((s) => s.data[k])]) }}>
      {box(
        <svg width={width} height={height} className="c-svg" role="img" aria-label={typeof title === 'string' ? title : 'Line chart'}>
          <YGrid ticks={ticks} y={y} w={iw} fmtY={yFormat} />
          <line className="c-axis" x1={M.l} x2={M.l + iw} y1={y(Math.max(d0, Math.min(0, d1)))} y2={y(Math.max(d0, Math.min(0, d1)))} />
          {x.map((l, k) => k % step === 0 && <text key={k} className="c-tick" x={px(k)} y={height - 8} textAnchor="middle">{l}</text>)}
          {vis.map(({ s, i }, vi) => {
            const pts: Array<[number, number]> = s.data.map((v, k) => [px(k), y(stackedVals ? stackedVals[vi][k][1] : v)]);
            const base = stackedVals ? stackedVals[vi].map((p, k) => [px(k), y(p[0])] as [number, number]).reverse() : null;
            const c = colorOf(s, i);
            const d = linePath(pts, smooth);
            const last = pts[pts.length - 1];
            return (
              <g key={s.name} style={{ color: c }}>
                {(area || stacked) && <path className="c-area" d={d + (base ? 'L' + base.map((p) => p.join(' ')).join('L') : `L${last[0]} ${y(Math.max(d0, 0))}L${pts[0][0]} ${y(Math.max(d0, 0))}`) + 'Z'} fill={c} style={{ opacity: stacked ? 0.55 : 0.1 }} />}
                <path className="c-line" d={d} stroke={c} pathLength={1} style={{ animationDelay: `${vi * 90}ms` }} />
                <rect className="c-dot" x={last[0] - 4} y={last[1] - 4} width={8} height={8} fill={c} />
                {endLabels && <text className="c-endlabel" x={last[0] + 10} y={last[1]} dy="0.32em">{s.name}</text>}
              </g>
            );
          })}
          {hi !== null && <g pointerEvents="none"><line className="c-cross" x1={px(hi)} x2={px(hi)} y1={M.t} y2={M.t + ih} />
            {vis.map(({ s, i }, vi) => <rect key={s.name} className="c-dot c-dot--hi" x={px(hi) - 4.5} y={(y(stackedVals ? stackedVals[vi][hi][1] : s.data[hi])) - 4.5} width={9} height={9} fill={colorOf(s, i)} />)}</g>}
          <rect x={M.l} y={M.t} width={iw} height={ih} fill="transparent" onPointerMove={move} onPointerLeave={() => { setHi(null); setTip(null); }} />
        </svg>
      )}
    </ChartFrame>
  );
}
export const AreaChart = (p: LineChartProps) => <LineChart area {...p} />;

/* =========================================================================== Bar */
export interface BarChartProps extends Common { categories: string[]; series: Series[]; orientation?: 'vertical' | 'horizontal'; stacked?: boolean; maxBar?: number; lollipop?: boolean; valueLabels?: boolean; gapPx?: number }
export function BarChart({ categories, series, orientation = 'vertical', stacked, maxBar = 24, lollipop, valueLabels, gapPx = 2, title, subtitle, height, className, yFormat = (n) => fmt(n, true), legend = true, footer }: BarChartProps) {
  const vertical = orientation === 'vertical';
  const H = height ?? (vertical ? 280 : Math.max(180, categories.length * 40 + 44));
  const [hidden, setHidden] = useState<string[]>([]);
  const [hov, setHov] = useState<string | null>(null);
  const { width, setTip, rel, box } = useChart(H);
  const vis = series.map((s, i) => ({ s, i })).filter(({ s }) => !hidden.includes(s.name));
  const L = vertical ? M.l : Math.min(150, Math.max(...categories.map((c) => c.length)) * 6.6 + 18);
  const R = vertical ? M.r : 48;
  const iw = Math.max(0, width - L - R), ih = H - M.t - M.b;
  const n = categories.length, k = vis.length;
  const acc = categories.map(() => ({ pos: 0, neg: 0 }));
  const segs = vis.map(({ s, i }) => ({ s, i, d: s.data.map((v, ci) => { if (!stacked) return [0, v] as [number, number]; const a = acc[ci]; const from = v >= 0 ? a.pos : a.neg; if (v >= 0) a.pos += v; else a.neg += v; return [from, from + v] as [number, number]; }) }));
  const extent = segs.flatMap((g) => g.d.flat());
  const [d0, d1] = niceDomain(Math.min(0, ...extent), Math.max(0, ...extent, 1), 5);
  const vs = vertical ? linear(d0, d1, M.t + ih, M.t) : linear(d0, d1, L, L + iw);
  const band = (vertical ? iw : ih) / n;
  const groupK = stacked ? 1 : k;
  const bt = Math.min(maxBar, (band * (maxBar > 100 ? 1 : 0.72) - gapPx * (groupK - 1)) / groupK - (maxBar > 100 ? gapPx : 0));
  const groupW = bt * groupK + gapPx * (groupK - 1);
  const ticks = niceTicks(d0, d1, 5);
  const step = vertical ? xLabelStep(n, iw, Math.max(...categories.map((c) => c.length))) : 1;
  const single = k === 1 && !stacked;
  const showVals = valueLabels ?? single;
  const rect = (ci: number, si: number, v0: number, v1: number, first: boolean) => {
    const cross = (vertical ? L : M.t) + band * ci + (band - groupW) / 2 + (stacked ? 0 : si * (bt + gapPx));
    let a0 = vs(v0), a1 = vs(v1);
    if (stacked && !first) a0 += a0 > a1 ? -1 : 1; // 2px surface gap between segments
    return vertical ? { x: cross, y: Math.min(a0, a1), w: bt, h: Math.abs(a1 - a0), up: v1 >= v0 } : { x: Math.min(a0, a1), y: cross, w: Math.abs(a1 - a0), h: bt, up: v1 >= v0 };
  };
  const zero = vs(0);
  return (
    <ChartFrame title={title} subtitle={subtitle} className={className} footer={footer}
      legend={legend && series.length > 1 ? <Legend hidden={hidden} onToggle={(nm) => setHidden((h) => (h.includes(nm) ? h.filter((v) => v !== nm) : [...h, nm]))} items={series.map((s, i) => ({ name: s.name, color: colorOf(s, i) }))} /> : undefined}
      table={{ columns: ['', ...series.map((s) => s.name)], rows: categories.map((c, ci) => [c, ...series.map((s) => s.data[ci])]) }}>
      {box(
        <svg width={width} height={H} className="c-svg" role="img" aria-label={typeof title === 'string' ? title : 'Bar chart'}>
          {vertical ? <YGrid ticks={ticks} y={vs} w={iw} fmtY={yFormat} /> : ticks.map((t) => <g key={t}><line className="c-grid" x1={vs(t)} x2={vs(t)} y1={M.t} y2={M.t + ih} /><text className="c-tick" x={vs(t)} y={H - 8} textAnchor="middle">{yFormat(t)}</text></g>)}
          {vertical ? <line className="c-axis" x1={L} x2={L + iw} y1={zero} y2={zero} /> : <line className="c-axis" x1={zero} x2={zero} y1={M.t} y2={M.t + ih} />}
          {categories.map((c, ci) => vertical ? (ci % step === 0 && <text key={ci} className="c-tick" x={L + band * ci + band / 2} y={H - 8} textAnchor="middle">{c}</text>) : <text key={ci} className="c-tick c-tick--cat" x={L - 10} y={M.t + band * ci + band / 2} dy="0.32em" textAnchor="end">{c}</text>)}
          {segs.map((g, si) => g.d.map(([v0, v1], ci) => {
            const val = g.s.data[ci]; if (val === 0) return null;
            const isTop = !stacked || g.s === [...segs].reverse().find((q) => (q.s.data[ci] >= 0) === (val >= 0) && q.s.data[ci] !== 0)?.s;
            const r = rect(ci, si, v0, v1, !stacked || Math.abs(v0) < 1e-9);
            const c = colorOf(g.s, g.i);
            const key = `${g.s.name}|${ci}`;
            const end = !isTop ? 'none' : vertical ? (r.up ? 'top' : 'bottom') : r.up ? 'right' : 'left';
            const tipFor = (e: React.PointerEvent) => { const [mx, my] = rel(e); setHov(key); setTip({ x: mx, y: my - 16, title: categories[ci], rows: stacked || k > 1 ? vis.map(({ s, i }) => ({ color: colorOf(s, i), name: s.name, value: fmt(s.data[ci]) })) : [{ color: c, name: g.s.name, value: fmt(val) }] }); };
            const dim = hov && hov !== key ? 0.55 : 1;
            return (
              <g key={key} onPointerMove={tipFor} onPointerLeave={() => setHov(null)} style={{ opacity: dim, transition: 'opacity var(--d2) var(--ease)' }}>
                {lollipop ? (
                  <>
                    <line stroke={c} strokeWidth={2} strokeLinecap="butt" className={vertical ? 'c-bar c-bar--v' : 'c-bar c-bar--h'} style={{ animationDelay: `${ci * 30}ms` }} x1={vertical ? r.x + r.w / 2 : zero} x2={vertical ? r.x + r.w / 2 : r.x + (r.up ? r.w : 0)} y1={vertical ? zero : r.y + r.h / 2} y2={vertical ? r.y + (r.up ? 0 : r.h) : r.y + r.h / 2} />
                    <rect className="c-dot" fill={c} width={10} height={10} x={(vertical ? r.x + r.w / 2 : r.x + (r.up ? r.w : 0)) - 5} y={(vertical ? r.y + (r.up ? 0 : r.h) : r.y + r.h / 2) - 5} />
                  </>
                ) : (
                  <path className={cx('c-bar', vertical ? 'c-bar--v' : 'c-bar--h')} d={barPath(r.x, r.y, r.w, r.h, 4, end)} fill={c} style={{ animationDelay: `${ci * 30 + si * 40}ms` }} />
                )}
              </g>
            );
          }))}
          {showVals && segs[0] && segs[0].d.map(([, v], ci) => { const r = rect(ci, 0, 0, v, true); const pos = vertical ? { x: r.x + r.w / 2, y: r.up ? r.y - 6 : r.y + r.h + 14, a: 'middle' as const } : { x: r.up ? r.x + r.w + 6 : r.x - 6, y: r.y + r.h / 2 + 4, a: r.up ? ('start' as const) : ('end' as const) }; return <text key={ci} className="c-val" x={pos.x} y={pos.y} textAnchor={pos.a}>{fmt(v)}</text>; })}
        </svg>
      )}
    </ChartFrame>
  );
}

/* ===================================================================== Histogram */
export function Histogram({ values, bins = 10, name = 'Count', ...rest }: Common & { values: number[]; bins?: number; name?: string }) {
  const min = Math.min(...values), max = Math.max(...values), w = (max - min) / bins || 1;
  const counts = new Array(bins).fill(0); values.forEach((v) => { counts[Math.min(bins - 1, Math.floor((v - min) / w))]++; });
  const labels = counts.map((_, i) => fmt(min + i * w));
  return <BarChart {...rest} categories={labels} series={[{ name, data: counts }]} maxBar={999} gapPx={2} valueLabels={false} legend={false} />;
}

/* ===================================================================== Scatter / Bubble */
export interface Point { x: number; y: number; r?: number; label?: string }
export interface ScatterSeries { name: string; points: Point[]; color?: string }
export function ScatterChart({ series, xTitle, yTitle, bubble, title, subtitle, height = 320, className, legend = true, footer }: Common & { series: ScatterSeries[]; xTitle?: string; yTitle?: string; bubble?: boolean }) {
  const { width, setTip, rel, box } = useChart(height);
  const [near, setNear] = useState<string | null>(null);
  const iw = Math.max(0, width - M.l - M.r), ih = height - M.t - M.b - 14;
  const all = series.flatMap((s) => s.points);
  const [x0, x1] = niceDomain(Math.min(...all.map((p) => p.x)), Math.max(...all.map((p) => p.x)));
  const [y0, y1] = niceDomain(Math.min(...all.map((p) => p.y)), Math.max(...all.map((p) => p.y)));
  const sx = linear(x0, x1, M.l, M.l + iw), sy = linear(y0, y1, M.t + ih, M.t);
  const rMax = Math.max(...all.map((p) => p.r ?? 1));
  const rad = (p: Point) => (bubble ? 6 + Math.sqrt((p.r ?? 1) / rMax) * 16 : 5);
  const flat = series.flatMap((s, si) => s.points.map((p, pi) => ({ s, si, p, key: `${si}|${pi}` })));
  const move = (e: React.PointerEvent) => {
    const [mx, my] = rel(e); let best: (typeof flat)[number] | null = null, bd = 30 * 30;
    flat.forEach((f) => { const d = (sx(f.p.x) - mx) ** 2 + (sy(f.p.y) - my) ** 2; if (d < bd) { bd = d; best = f; } });
    if (!best) { setNear(null); setTip(null); return; }
    const b = best as (typeof flat)[number];
    setNear(b.key); setTip({ x: sx(b.p.x), y: sy(b.p.y) - 12, title: b.p.label ?? b.s.name, rows: [{ color: colorOf({ name: '', data: [], color: b.s.color }, b.si), name: xTitle ?? 'x', value: fmt(b.p.x) }, { name: yTitle ?? 'y', value: fmt(b.p.y) }, ...(bubble ? [{ name: 'size', value: fmt(b.p.r ?? 0) }] : [])] });
  };
  return (
    <ChartFrame title={title} subtitle={subtitle} className={className} footer={footer} legend={legend && series.length > 1 ? <Legend shape="dot" items={series.map((s, i) => ({ name: s.name, color: colorOf({ name: '', data: [], color: s.color }, i) }))} /> : undefined}
      table={{ columns: ['Series', 'Label', xTitle ?? 'x', yTitle ?? 'y', ...(bubble ? ['size'] : [])], rows: flat.map((f) => [f.s.name, f.p.label ?? '', f.p.x, f.p.y, ...(bubble ? [f.p.r ?? 0] : [])]) }}>
      {box(
        <svg width={width} height={height} className="c-svg" role="img" aria-label={typeof title === 'string' ? title : 'Scatter chart'}>
          <YGrid ticks={niceTicks(y0, y1)} y={sy} w={iw} fmtY={(n) => fmt(n, true)} />
          {niceTicks(x0, x1).map((t) => <g key={t}><line className="c-grid c-grid--v" x1={sx(t)} x2={sx(t)} y1={M.t} y2={M.t + ih} /><text className="c-tick" x={sx(t)} y={M.t + ih + 16} textAnchor="middle">{fmt(t, true)}</text></g>)}
          {xTitle && <text className="c-axtitle" x={M.l + iw / 2} y={height - 4} textAnchor="middle">{xTitle}</text>}
          {yTitle && <text className="c-axtitle" transform={`translate(12 ${M.t + ih / 2}) rotate(-90)`} textAnchor="middle">{yTitle}</text>}
          {flat.map((f, i) => <rect key={f.key} className="c-pt" x={sx(f.p.x) - (rad(f.p) + (near === f.key ? 2 : 0))} y={sy(f.p.y) - (rad(f.p) + (near === f.key ? 2 : 0))} width={(rad(f.p) + (near === f.key ? 2 : 0)) * 2} height={(rad(f.p) + (near === f.key ? 2 : 0)) * 2} fill={colorOf({ name: '', data: [], color: f.s.color }, f.si)} style={{ opacity: bubble ? 0.62 : 1, animationDelay: `${Math.min(i * 8, 400)}ms` }} />)}
          <rect x={M.l} y={M.t} width={iw} height={ih} fill="transparent" onPointerMove={move} onPointerLeave={() => { setNear(null); setTip(null); }} />
        </svg>
      )}
    </ChartFrame>
  );
}
export const BubbleChart = (p: Parameters<typeof ScatterChart>[0]) => <ScatterChart bubble {...p} />;

/* ===================================================================== Waterfall */
export function WaterfallChart({ steps, title, subtitle, height = 280, className, yFormat = (n) => fmt(n, true), footer }: Common & { steps: Array<{ label: string; value: number; total?: boolean }> }) {
  const { width, setTip, rel, box } = useChart(height);
  let run = 0; const bars = steps.map((s, i) => { if (s.total && i === 0) run = s.value; const from = s.total ? 0 : run; const to = s.total ? run : run + s.value; if (!s.total) run = to; return { ...s, from, to: s.total ? run : to }; });
  const iw = Math.max(0, width - M.l - M.r), ih = height - M.t - M.b;
  const ext = bars.flatMap((b) => [b.from, b.to]); const [d0, d1] = niceDomain(Math.min(0, ...ext), Math.max(...ext));
  const y = linear(d0, d1, M.t + ih, M.t); const band = iw / bars.length; const bt = Math.min(36, band * 0.62);
  return (
    <ChartFrame title={title} subtitle={subtitle} className={className} footer={footer}
      legend={<Legend items={[{ name: 'Increase', color: 'var(--accent)' }, { name: 'Decrease', color: 'var(--red)' }, { name: 'Total', color: 'var(--ink)' }]} />}
      table={{ columns: ['Step', 'Change', 'Running total'], rows: bars.map((b) => [b.label, b.total ? '—' : b.value, b.to]) }}>
      {box(
        <svg width={width} height={height} className="c-svg">
          <YGrid ticks={niceTicks(d0, d1)} y={y} w={iw} fmtY={yFormat} /><line className="c-axis" x1={M.l} x2={M.l + iw} y1={y(0)} y2={y(0)} />
          {bars.map((b, i) => {
            const x = M.l + band * i + (band - bt) / 2; const top = Math.min(y(b.from), y(b.to)), h = Math.abs(y(b.from) - y(b.to));
            const c = b.total ? 'var(--ink)' : b.value >= 0 ? 'var(--accent)' : 'var(--red)';
            return (
              <g key={i} onPointerMove={(e) => { const [mx, my] = rel(e); setTip({ x: mx, y: my - 14, title: b.label, rows: [{ color: c, name: b.total ? 'Total' : b.value >= 0 ? 'Increase' : 'Decrease', value: (b.total ? '' : b.value > 0 ? '+' : '') + fmt(b.total ? b.to : b.value) }] }); }}>
                {i < bars.length - 1 && <line className="c-conn" x1={x + bt} x2={x + band} y1={y(b.to)} y2={y(b.to)} />}
                <path className="c-bar c-bar--v" d={barPath(x, top, bt, Math.max(h, 1), 4, b.total || b.value >= 0 ? 'top' : 'bottom')} fill={c} style={{ animationDelay: `${i * 50}ms` }} />
                <text className="c-val" x={x + bt / 2} y={top - 6} textAnchor="middle">{b.total ? fmt(b.to, true) : (b.value > 0 ? '+' : '') + fmt(b.value, true)}</text>
                <text className="c-tick" x={x + bt / 2} y={height - 8} textAnchor="middle">{b.label}</text>
              </g>
            );
          })}
        </svg>
      )}
    </ChartFrame>
  );
}

/* ===================================================================== Candlestick */
export interface Candle { label: string; o: number; h: number; l: number; c: number }
export function CandlestickChart({ data, title, subtitle, height = 300, className, footer }: Common & { data: Candle[] }) {
  const { width, setTip, rel, box } = useChart(height);
  const iw = Math.max(0, width - M.l - M.r), ih = height - M.t - M.b;
  const [d0, d1] = niceDomain(Math.min(...data.map((d) => d.l)), Math.max(...data.map((d) => d.h)));
  const y = linear(d0, d1, M.t + ih, M.t); const band = iw / data.length; const bt = Math.min(14, band * 0.6); const step = xLabelStep(data.length, iw, 5);
  return (
    <ChartFrame title={title} subtitle={subtitle} className={className} footer={footer} legend={<Legend items={[{ name: 'Close above open', color: 'var(--green)' }, { name: 'Close below open (hollow)', color: 'var(--red)' }]} />}
      table={{ columns: ['', 'Open', 'High', 'Low', 'Close'], rows: data.map((d) => [d.label, d.o, d.h, d.l, d.c]) }}>
      {box(
        <svg width={width} height={height} className="c-svg">
          <YGrid ticks={niceTicks(d0, d1)} y={y} w={iw} fmtY={(n) => fmt(n, true)} />
          {data.map((d, i) => {
            const up = d.c >= d.o; const cx0 = M.l + band * i + band / 2; const c = up ? 'var(--green)' : 'var(--red)';
            return (
              <g key={i} onPointerMove={(e) => { const [mx, my] = rel(e); setTip({ x: mx, y: my - 14, title: d.label, rows: [{ name: 'Open', value: fmt(d.o) }, { name: 'High', value: fmt(d.h) }, { name: 'Low', value: fmt(d.l) }, { color: c, name: 'Close', value: fmt(d.c) }] }); }}>
                <line className="c-wick" x1={cx0} x2={cx0} y1={y(d.h)} y2={y(d.l)} stroke={c} />
                <rect className="c-bar c-bar--v" x={cx0 - bt / 2} y={y(Math.max(d.o, d.c))} width={bt} height={Math.max(2, Math.abs(y(d.o) - y(d.c)))} fill={up ? c : 'var(--paper)'} stroke={c} strokeWidth={1.5} style={{ animationDelay: `${i * 20}ms` }} />
                {i % step === 0 && <text className="c-tick" x={cx0} y={height - 8} textAnchor="middle">{d.label}</text>}
              </g>
            );
          })}
        </svg>
      )}
    </ChartFrame>
  );
}

/* ===================================================================== Box plot */
export interface BoxStat { label: string; min: number; q1: number; med: number; q3: number; max: number }
export function BoxPlot({ data, title, subtitle, height = 280, className, footer }: Common & { data: BoxStat[] }) {
  const { width, setTip, rel, box } = useChart(height);
  const iw = Math.max(0, width - M.l - M.r), ih = height - M.t - M.b;
  const [d0, d1] = niceDomain(Math.min(...data.map((d) => d.min)), Math.max(...data.map((d) => d.max)));
  const y = linear(d0, d1, M.t + ih, M.t); const band = iw / data.length; const bw = Math.min(40, band * 0.5);
  return (
    <ChartFrame title={title} subtitle={subtitle} className={className} footer={footer} table={{ columns: ['', 'Min', 'Q1', 'Median', 'Q3', 'Max'], rows: data.map((d) => [d.label, d.min, d.q1, d.med, d.q3, d.max]) }}>
      {box(
        <svg width={width} height={height} className="c-svg">
          <YGrid ticks={niceTicks(d0, d1)} y={y} w={iw} fmtY={(n) => fmt(n, true)} />
          {data.map((d, i) => {
            const c0 = M.l + band * i + band / 2; const c = seriesColor(0);
            return (
              <g key={i} onPointerMove={(e) => { const [mx, my] = rel(e); setTip({ x: mx, y: my - 14, title: d.label, rows: [['Max', d.max], ['Q3', d.q3], ['Median', d.med], ['Q1', d.q1], ['Min', d.min]].map(([n, v]) => ({ name: n as string, value: fmt(v as number) })) }); }}>
                <line className="c-wick" x1={c0} x2={c0} y1={y(d.max)} y2={y(d.min)} stroke="var(--g-500)" />
                <line className="c-wick" x1={c0 - bw / 4} x2={c0 + bw / 4} y1={y(d.max)} y2={y(d.max)} stroke="var(--g-500)" /><line className="c-wick" x1={c0 - bw / 4} x2={c0 + bw / 4} y1={y(d.min)} y2={y(d.min)} stroke="var(--g-500)" />
                <rect className="c-bar c-bar--v" x={c0 - bw / 2} y={y(d.q3)} width={bw} height={y(d.q1) - y(d.q3)} fill={c} style={{ opacity: 0.22, animationDelay: `${i * 40}ms` }} stroke={c} strokeWidth={1.5} />
                <line stroke="var(--ink)" strokeWidth={2} x1={c0 - bw / 2} x2={c0 + bw / 2} y1={y(d.med)} y2={y(d.med)} />
                <text className="c-tick" x={c0} y={height - 8} textAnchor="middle">{d.label}</text>
              </g>
            );
          })}
        </svg>
      )}
    </ChartFrame>
  );
}

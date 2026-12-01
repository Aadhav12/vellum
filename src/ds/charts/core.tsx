import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../utils';
import { Icon } from '../Icon';
import './charts.css';

/** Categorical series colours — fixed order, validated (CVD ΔE ≥ 10, see charts.css). Never cycled. */
export const seriesColor = (i: number) => `var(--s${(i % 8) + 1})`;
export interface Series { name: string; data: number[]; color?: string }

/* ------------------------------------------------------------ measuring */
export function useWidth<T extends HTMLElement>(): [React.RefObject<T>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/* --------------------------------------------------------------- scales */
export const linear = (d0: number, d1: number, r0: number, r1: number) => (v: number) => (d1 === d0 ? (r0 + r1) / 2 : r0 + ((v - d0) / (d1 - d0)) * (r1 - r0));
export function niceTicks(min: number, max: number, count = 5): number[] {
  if (min === max) { max = min + 1; }
  const span = max - min, raw = span / count, mag = 10 ** Math.floor(Math.log10(raw)), n = raw / mag;
  const step = (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
  const out: number[] = []; for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-6; v += step) out.push(+v.toFixed(10));
  return out;
}
export function niceDomain(min: number, max: number, count = 5): [number, number] {
  const t = niceTicks(min, max, count); const step = t.length > 1 ? t[1] - t[0] : 1;
  return [Math.floor(min / step) * step, Math.ceil(max / step) * step];
}
export const fmt = (n: number, compact = false) => {
  if (compact && Math.abs(n) >= 1000) return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  return new Intl.NumberFormat('en', { maximumFractionDigits: Math.abs(n) < 10 && n % 1 ? 2 : 0 }).format(n);
};

/* ---------------------------------------------------------------- paths */
export function linePath(pts: Array<[number, number]>, smooth = false) {
  if (!pts.length) return '';
  if (!smooth || pts.length < 3) return 'M' + pts.map((p) => p.join(' ')).join('L');
  // monotone-ish cubic: horizontal tangents keep it free of overshoot
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], m = (x0 + x1) / 2; d += `C${m} ${y0} ${m} ${y1} ${x1} ${y1}`; }
  return d;
}
/** Rect with only the data-end rounded (r px), square at the baseline. */
export function barPath(x: number, y: number, w: number, h: number, r: number, end: 'top' | 'bottom' | 'left' | 'right' | 'none') {
  r = 0; // square system: no rounded data-ends
  if (end === 'none' || r === 0) return `M${x} ${y}h${w}v${h}h${-w}z`;
  if (end === 'top') return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}z`;
  if (end === 'bottom') return `M${x} ${y}V${y + h - r}Q${x} ${y + h} ${x + r} ${y + h}H${x + w - r}Q${x + w} ${y + h} ${x + w} ${y + h - r}V${y}z`;
  if (end === 'right') return `M${x} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x}z`;
  return `M${x + w} ${y}H${x + r}Q${x} ${y} ${x} ${y + r}V${y + h - r}Q${x} ${y + h} ${x + r} ${y + h}H${x + w}z`;
}
export function arcPath(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const p = (r: number, a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = p(r1, a0), [x1, y1] = p(r1, a1), [x2, y2] = p(r0, a1), [x3, y3] = p(r0, a0);
  return `M${x0} ${y0}A${r1} ${r1} 0 ${large} 1 ${x1} ${y1}` + (r0 > 0 ? `L${x2} ${y2}A${r0} ${r0} 0 ${large} 0 ${x3} ${y3}Z` : `L${cx} ${cy}Z`);
}

/* -------------------------------------------------------------- tooltip */
export interface TipState { x: number; y: number; title?: ReactNode; rows: Array<{ color?: string; name: ReactNode; value: ReactNode; line?: boolean }> }
export function Tooltip2({ tip, boxW }: { tip: TipState | null; boxW: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => { if (ref.current) setW(ref.current.offsetWidth); }, [tip]);
  if (!tip) return null;
  const flip = tip.x + w + 18 > boxW;
  return (
    <div ref={ref} className="c-tip" role="status" style={{ left: flip ? tip.x - w - 14 : tip.x + 14, top: tip.y }}>
      {tip.title != null && <div className="c-tip__t">{tip.title}</div>}
      {tip.rows.map((r, i) => (
        <div key={i} className="c-tip__r">
          {r.color && <i className={r.line ? 'is-line' : undefined} style={{ background: r.color }} />}
          <b>{r.value}</b><span>{r.name}</span>
        </div>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------- legend */
export function Legend({ items, shape = 'rect', hidden, onToggle }: { items: Array<{ name: string; color: string; value?: ReactNode }>; shape?: 'rect' | 'line' | 'dot'; hidden?: string[]; onToggle?: (n: string) => void }) {
  return (
    <ul className="c-legend" aria-label="Legend">
      {items.map((it) => {
        const off = hidden?.includes(it.name);
        const C = onToggle ? 'button' : 'span';
        return (
          <li key={it.name}>
            <C {...(onToggle ? { type: 'button', onClick: () => onToggle(it.name), 'aria-pressed': !off } : {})} className="c-legend__i" data-off={off || undefined}>
              <i className={`is-${shape}`} style={{ background: it.color }} />{it.name}{it.value != null && <em>{it.value}</em>}
            </C>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------------------------------------------------------------- frame */
export interface FrameProps { title?: ReactNode; subtitle?: ReactNode; legend?: ReactNode; table?: { columns: string[]; rows: Array<Array<string | number>> }; actions?: ReactNode; children: ReactNode; className?: string; footer?: ReactNode }
/** Card chrome for a chart: title, legend, and a "Table" view so no value is hover-only. */
export function ChartFrame({ title, subtitle, legend, table, actions, children, className, footer }: FrameProps) {
  const [view, setView] = useState<'chart' | 'table'>('chart');
  return (
    <figure className={cx('c-frame', className)}>
      {(title || table || actions) && (
        <figcaption className="c-frame__head">
          <div>{title && <h4>{title}</h4>}{subtitle && <p>{subtitle}</p>}</div>
          <div className="c-frame__act">{actions}{table && (
            <button type="button" className="c-viewtoggle" aria-pressed={view === 'table'} onClick={() => setView(view === 'chart' ? 'table' : 'chart')} title="Toggle table view"><Icon name={view === 'chart' ? 'list' : 'grid'} size={14} />{view === 'chart' ? 'Table' : 'Chart'}</button>)}</div>
        </figcaption>
      )}
      <div className="c-frame__in">
      {legend && <div className="c-frame__legend">{legend}</div>}
      <div className="c-frame__body">
        <div className="c-view" data-on={view === 'chart' || undefined} aria-hidden={view !== 'chart'}>{children}</div>
        {table && view === 'table' && (
          <div className="c-table"><table><thead><tr>{table.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>{table.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} className={j ? 'is-num' : undefined}>{typeof v === 'number' ? fmt(v) : v}</td>)}</tr>)}</tbody></table></div>)}
      </div>
      {footer && <div className="c-frame__foot">{footer}</div>}
      </div>
    </figure>
  );
}

/** Wrapper that owns width + tooltip positioning. */
export function useChart(height: number) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [tip, setTip] = useState<TipState | null>(null);
  const rel = useCallback((e: { clientX: number; clientY: number }) => { const r = ref.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; }, [ref]);
  const box = (children: ReactNode) => (
    <div ref={ref} className="c-box" style={{ height }} onPointerLeave={() => setTip(null)}>
      {width > 0 && children}<Tooltip2 tip={tip} boxW={width} />
    </div>
  );
  return { width, tip, setTip, rel, box };
}

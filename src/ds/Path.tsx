import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from './utils';
import { Icon } from './Icon';
import './path.css';

export type NodeState = 'done' | 'cur' | 'lock' | 'review' | 'fail' | 'open';
export interface PathNodeProps { glyph?: ReactNode; state?: NodeState; boss?: boolean; title: ReactNode; sub?: ReactNode; offset?: number; onClick?: () => void }

export function PathNode({ glyph, state = 'open', boss, title, sub, offset = 0, onClick }: PathNodeProps) {
  const g = glyph ?? (state === 'done' ? '✓' : state === 'fail' ? '✗' : boss ? '★' : '◆');
  return (
    <button type="button" className="v-pn" data-offset={offset} style={{ transform: `translateX(${offset}px)` }} disabled={state === 'lock'} onClick={onClick} data-state={state}>
      <span className={cx('v-node', boss && 'v-node--boss')} data-state={state}>{g}</span>
      <span className="v-pn__t"><b>{title}</b>{sub && <span>{sub}</span>}</span>
    </button>
  );
}
export function PathSection({ children }: { children: ReactNode }) { return <div className="v-psect"><span>{children}</span></div>; }

/** Lays out nodes vertically and draws a smooth connector through every node centre. */
export function PathMap({ children, solidUntil = 0 }: { children: ReactNode; solidUntil?: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [d, setD] = useState<{ solid: string; dashed: string; w: number; h: number }>({ solid: '', dashed: '', w: 0, h: 0 });
  const draw = () => {
    const w = wrap.current; if (!w) return;
    const base = w.getBoundingClientRect();
    const pts = [...w.querySelectorAll<HTMLElement>('.v-node')].map((n) => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2 - base.left, r.top + r.height / 2 - base.top]; });
    const seg = (a: number[], b: number[]) => { const m = (a[1] + b[1]) / 2; return `M${a[0]} ${a[1]} C${a[0]} ${m} ${b[0]} ${m} ${b[0]} ${b[1]}`; };
    let solid = '', dashed = '';
    for (let i = 0; i < pts.length - 1; i++) (i < solidUntil ? (solid += seg(pts[i], pts[i + 1])) : (dashed += seg(pts[i], pts[i + 1])));
    setD((o) => (o.solid === solid && o.dashed === dashed && o.w === base.width && o.h === base.height ? o : { solid, dashed, w: base.width, h: base.height }));
  };
  useLayoutEffect(() => { draw(); const ro = new ResizeObserver(draw); if (wrap.current) ro.observe(wrap.current); document.fonts?.ready.then(draw); return () => ro.disconnect(); }); // eslint-disable-line
  return (
    <div ref={wrap} className="v-pathmap">
      <svg className="v-pathmap__svg" width={d.w} height={d.h}>
        <path d={d.solid} fill="none" stroke="var(--accent)" strokeWidth="1.5" />
        <path d={d.dashed} fill="none" stroke="var(--g-400)" strokeWidth="1" strokeDasharray="4 4" />
      </svg>
      <div className="v-pathmap__list">{children}</div>
    </div>
  );
}

export function ContinueBar({ label = 'Continue', title, onClick }: { label?: string; title: ReactNode; onClick?: () => void }) {
  return <button type="button" className="v-continue" onClick={onClick}><span><span className="v-label">{label}</span><b>{title}</b></span><Icon name="arrowRight" size={18} /></button>;
}

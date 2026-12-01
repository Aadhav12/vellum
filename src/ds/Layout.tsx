import { useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { cx, toneAttr, useControllable, type Tone } from './utils';
import { Icon, type IconName } from './Icon';
import { Checkbox } from './Choice';
import './layout.css';

/* -------------------------------------------------------------------- Card */
export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> { title?: ReactNode; meta?: ReactNode; footer?: ReactNode; soft?: boolean; interactive?: boolean; tone?: Tone; flush?: boolean }
export function Card({ title, meta, footer, soft, interactive, tone, flush, className, children, ...rest }: CardProps) {
  return (
    <div data-tone={toneAttr(tone)} className={cx('v-card', soft && 'v-card--soft', interactive && 'v-card--interactive', flush && 'v-card--flush', className)} tabIndex={interactive ? 0 : undefined} {...rest}>
      {(title || meta) && <div className="v-card__head"><h3>{title}</h3>{meta && <span>{meta}</span>}</div>}
      <div className="v-card__body">{children}</div>
      {footer && <div className="v-card__foot">{footer}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------- Tabs */
export interface TabItem { value: string; label: ReactNode; icon?: IconName; count?: number; disabled?: boolean; panel?: ReactNode }
/** Underline tabs: one indicator that slides + resizes between labels. */
export function Tabs({ items, value, defaultValue, onChange, variant = 'line', className }: { items: TabItem[]; value?: string; defaultValue?: string; onChange?: (v: string) => void; variant?: 'line' | 'box'; className?: string }) {
  const [v, set] = useControllable(value, defaultValue ?? items[0].value, onChange);
  const list = useRef<HTMLDivElement>(null);
  const [r, setR] = useState<{ x: number; w: number } | null>(null);
  const measure = () => { const el = list.current?.querySelector<HTMLElement>('[aria-selected="true"]'); if (el) setR({ x: el.offsetLeft, w: el.offsetWidth }); };
  useLayoutEffect(measure, [v, items.length]); // eslint-disable-line
  useEffect(() => { const ro = new ResizeObserver(measure); if (list.current) ro.observe(list.current); document.fonts?.ready.then(measure); return () => ro.disconnect(); }, []); // eslint-disable-line
  const cur = items.find((i) => i.value === v);
  const kd = (e: React.KeyboardEvent) => {
    const en = items.filter((i) => !i.disabled); const i = en.findIndex((x) => x.value === v);
    const n = e.key === 'ArrowRight' ? en[(i + 1) % en.length] : e.key === 'ArrowLeft' ? en[(i - 1 + en.length) % en.length] : e.key === 'Home' ? en[0] : e.key === 'End' ? en[en.length - 1] : null;
    if (n) { e.preventDefault(); set(n.value); list.current?.querySelector<HTMLElement>(`[data-v="${n.value}"]`)?.focus(); }
  };
  return (
    <div className={cx('v-tabs', `v-tabs--${variant}`, className)}>
      <div ref={list} className="v-tabs__list" role="tablist" onKeyDown={kd}>
        {items.map((t) => (
          <button key={t.value} type="button" role="tab" data-v={t.value} aria-selected={t.value === v} tabIndex={t.value === v ? 0 : -1} disabled={t.disabled} onClick={() => set(t.value)}>
            {t.icon && <Icon name={t.icon} />}{t.label}{t.count != null && <em>{t.count}</em>}
          </button>
        ))}
        {r && <i className="v-tabs__ind" style={{ transform: `translateX(${r.x}px)`, width: r.w }} />}
      </div>
      {cur?.panel && <div key={v} role="tabpanel" className="v-tabs__panel">{cur.panel}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ TopBar */
export function TopBar({ brand, sub, items, active, onNavigate, stats, right }: { brand: ReactNode; sub?: ReactNode; items?: string[]; active?: string; onNavigate?: (s: string) => void; stats?: ReactNode; right?: ReactNode }) {
  const nav = useRef<HTMLElement>(null);
  const [r, setR] = useState<{ x: number; w: number } | null>(null);
  const measure = () => { const el = nav.current?.querySelector<HTMLElement>('[aria-current="page"]'); if (el) setR({ x: el.offsetLeft, w: el.offsetWidth }); else setR(null); };
  useLayoutEffect(measure, [active, items?.length]); // eslint-disable-line
  useEffect(() => { document.fonts?.ready.then(measure); window.addEventListener('resize', measure); return () => window.removeEventListener('resize', measure); }, []); // eslint-disable-line
  return (
    <header className="v-top">
      <div className="v-brand"><i />{brand}{sub && <span>{sub}</span>}</div>
      {items && <nav ref={nav} className="v-topnav">{items.map((i) => <a key={i} href="#" aria-current={i === active ? 'page' : undefined} onClick={(e) => { e.preventDefault(); onNavigate?.(i); }}>{i}</a>)}{r && <i style={{ transform: `translateX(${r.x}px)`, width: r.w }} />}</nav>}
      <div className="v-top__r">{stats && <div className="v-topstats">{stats}</div>}{right}</div>
    </header>
  );
}

/* -------------------------------------------------------------- Breadcrumb */
export function Breadcrumb({ items }: { items: Array<{ label: ReactNode; href?: string; onClick?: () => void }> }) {
  return (
    <nav aria-label="Breadcrumb" className="v-crumbs"><ol>{items.map((c, i) => (
      <li key={i} aria-current={i === items.length - 1 ? 'page' : undefined}>
        {i === items.length - 1 ? <span>{c.label}</span> : <a href={c.href ?? '#'} onClick={(e) => { if (c.onClick) { e.preventDefault(); c.onClick(); } }}>{c.label}</a>}
        {i < items.length - 1 && <Icon name="chevRight" size={12} />}
      </li>))}</ol></nav>
  );
}

/* -------------------------------------------------------------- Pagination */
export function Pagination({ page, pages, onChange, siblings = 1 }: { page: number; pages: number; onChange: (p: number) => void; siblings?: number }) {
  const set = new Set([1, pages, page, ...Array.from({ length: siblings }, (_, i) => page - i - 1), ...Array.from({ length: siblings }, (_, i) => page + i + 1)].filter((p) => p >= 1 && p <= pages));
  const nums = [...set].sort((a, b) => a - b); const out: Array<number | 'gap'> = [];
  nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) out.push('gap'); out.push(n); });
  return (
    <nav className="v-pager" aria-label="Pagination">
      <button type="button" aria-label="Previous" disabled={page <= 1} onClick={() => onChange(page - 1)}><Icon name="chevLeft" /></button>
      {out.map((p, i) => p === 'gap' ? <span key={'g' + i} className="v-pager__gap">…</span> : <button key={p} type="button" aria-current={p === page ? 'page' : undefined} onClick={() => onChange(p)}>{p}</button>)}
      <button type="button" aria-label="Next" disabled={page >= pages} onClick={() => onChange(page + 1)}><Icon name="chevRight" /></button>
    </nav>
  );
}

/* --------------------------------------------------------------- Accordion */
export function Accordion({ items, multiple, defaultOpen = [] }: { items: Array<{ id: string; title: ReactNode; meta?: ReactNode; content: ReactNode }>; multiple?: boolean; defaultOpen?: string[] }) {
  const [open, setOpen] = useState<string[]>(defaultOpen);
  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : multiple ? [...o, id] : [id]));
  return (
    <div className="v-acc">{items.map((it) => {
      const o = open.includes(it.id);
      return (
        <div key={it.id} className="v-acc__item" data-open={o || undefined}>
          <h4><button type="button" aria-expanded={o} aria-controls={`acc-${it.id}`} onClick={() => toggle(it.id)}><span>{it.title}</span>{it.meta && <em>{it.meta}</em>}<Icon name="plus" className="v-acc__ico" /></button></h4>
          <div className="v-collapse v-acc__panel" id={`acc-${it.id}`} role="region" data-open={o || undefined}><div><div className="v-acc__content">{it.content}</div></div></div>
        </div>);
    })}</div>
  );
}

/* ------------------------------------------------------------------- Table */
export interface Column<T> { key: string; header: ReactNode; render?: (row: T) => ReactNode; sortBy?: (row: T) => string | number; align?: 'left' | 'right' | 'center'; width?: number | string; mono?: boolean; serif?: boolean }
export function Table<T extends { id: string | number }>({ columns, rows, selectable, onSelect, caption, dense, missing }: { columns: Column<T>[]; rows: T[]; selectable?: boolean; onSelect?: (ids: Array<T['id']>) => void; caption?: string; dense?: boolean; missing?: (r: T) => boolean }) {
  const [sort, setSort] = useState<{ k: string; d: 1 | -1 } | null>(null);
  const [sel, setSel] = useState<Array<T['id']>>([]);
  const data = [...rows];
  if (sort) { const c = columns.find((c) => c.key === sort.k); if (c?.sortBy) data.sort((a, b) => { const x = c.sortBy!(a), y = c.sortBy!(b); return (x < y ? -1 : x > y ? 1 : 0) * sort.d; }); }
  const upd = (n: Array<T['id']>) => { setSel(n); onSelect?.(n); };
  return (
    <div className="v-tablewrap">
      <table className={cx('v-table', dense && 'v-table--dense')}>
        {caption && <caption>{caption}</caption>}
        <thead><tr>
          {selectable && <th style={{ width: 38 }}><Checkbox size="sm" aria-label="Select all" checked={sel.length === rows.length && rows.length > 0} indeterminate={sel.length > 0 && sel.length < rows.length} onChange={() => upd(sel.length === rows.length ? [] : rows.map((r) => r.id))} /></th>}
          {columns.map((c) => (
            <th key={c.key} style={{ width: c.width, textAlign: c.align }} aria-sort={sort?.k === c.key ? (sort.d === 1 ? 'ascending' : 'descending') : undefined}>
              {c.sortBy ? <button type="button" onClick={() => setSort(sort?.k === c.key ? (sort.d === 1 ? { k: c.key, d: -1 } : null) : { k: c.key, d: 1 })}>{c.header}<Icon name={sort?.k === c.key && sort.d === -1 ? 'arrowUp' : 'arrowDown'} size={11} /></button> : c.header}
            </th>))}
        </tr></thead>
        <tbody>{data.map((r) => (
          <tr key={r.id} data-selected={sel.includes(r.id) || undefined} data-miss={missing?.(r) || undefined}>
            {selectable && <td><Checkbox size="sm" aria-label="Select row" checked={sel.includes(r.id)} onChange={() => upd(sel.includes(r.id) ? sel.filter((x) => x !== r.id) : [...sel, r.id])} /></td>}
            {columns.map((c) => <td key={c.key} className={cx(c.mono && 'is-mono', c.serif && 'is-serif')} style={{ textAlign: c.align }}>{c.render ? c.render(r) : String((r as any)[c.key] ?? '')}</td>)}
          </tr>))}</tbody>
      </table>
    </div>
  );
}

/* ----------------------------------------------------------------- Stepper */
export function Stepper({ steps, current }: { steps: Array<{ title: ReactNode; desc?: ReactNode }>; current: number }) {
  return (
    <ol className="v-stepper">{steps.map((s, i) => (
      <li key={i} data-state={i < current ? 'done' : i === current ? 'cur' : 'todo'}>
        <span className="v-stepper__dot">{i < current ? <Icon name="check" size={14} /> : i + 1}</span>
        <span className="v-stepper__t"><b>{s.title}</b>{s.desc && <em>{s.desc}</em>}</span>
        {i < steps.length - 1 && <i className="v-stepper__line"><b style={{ transform: `scaleX(${i < current ? 1 : 0})` }} /></i>}
      </li>))}</ol>
  );
}

/* ---------------------------------------------------------------- Timeline */
export function Timeline({ items }: { items: Array<{ time: string; title: ReactNode; body?: ReactNode; tone?: Tone }> }) {
  return <ol className="v-timeline">{items.map((it, i) => <li key={i} data-tone={toneAttr(it.tone)}><span className="v-timeline__time">{it.time}</span><i /><div><b>{it.title}</b>{it.body && <p>{it.body}</p>}</div></li>)}</ol>;
}

export function EmptyState({ icon = 'sparkle', title, children, action }: { icon?: IconName; title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return <div className="v-empty"><span><Icon name={icon} size={22} /></span><b>{title}</b>{children && <p>{children}</p>}{action}</div>;
}

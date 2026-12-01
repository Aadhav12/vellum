import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cx, Floating, toneAttr, useControllable, type Size, type Tone } from './utils';
import { Icon } from './Icon';
import { Button, IconButton } from './Button';
import { Segmented } from './Choice';
import { Calendar, TimeColumns } from './DateTime';
import { addDays, addMonths, cmp, day0, formatDate, iso, monthGrid, monthName, same, startOfMonth, weekdayNames } from './dates';
import './time.css';

const pad = (n: number, l = 2) => String(Math.floor(n)).padStart(l, '0');
const hm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/* ============================================================== EventCalendar */
export interface CalEvent { id: string | number; title: string; start: Date; end?: Date; tone?: Tone; allDay?: boolean }
export interface EventCalendarProps { events: CalEvent[]; value?: Date; defaultValue?: Date; onSelectDate?: (d: Date) => void; onEventClick?: (e: CalEvent) => void; onCreate?: (d: Date) => void; view?: 'month' | 'week' | 'agenda'; locale?: string; weekStartsOn?: 0 | 1; maxPerDay?: number; hours?: [number, number]; className?: string }

const onDay = (e: CalEvent, d: Date) => { const s = day0(e.start), en = day0(e.end ?? e.start); return cmp(d, s) >= 0 && cmp(d, en) <= 0; };

/** Full-size scheduling calendar: month grid, week time-grid, and agenda — one shared header. */
export function EventCalendar({ events, value, defaultValue, onSelectDate, onEventClick, onCreate, view: v0 = 'month', locale = 'en-GB', weekStartsOn = 1, maxPerDay = 3, hours = [7, 21], className }: EventCalendarProps) {
  const today = useMemo(() => day0(new Date()), []);
  const [sel, setSel] = useControllable<Date>(value, defaultValue ?? today, onSelectDate);
  const [view, setView] = useState(v0);
  const [anchor, setAnchor] = useState(startOfMonth(sel));
  const [dir, setDir] = useState<1 | -1>(1);
  const names = weekdayNames(locale, weekStartsOn);
  const weekStart = (d: Date) => addDays(d, -((d.getDay() - weekStartsOn + 7) % 7));
  const step = (n: 1 | -1) => { setDir(n); setSel(view === 'week' ? addDays(sel, 7 * n) : sel); setAnchor(view === 'week' ? startOfMonth(addDays(sel, 7 * n)) : addMonths(anchor, n)); };
  const goToday = () => { setDir(cmp(today, anchor) < 0 ? -1 : 1); setAnchor(startOfMonth(today)); setSel(today); };
  const title = view === 'week' ? (() => { const a = weekStart(sel), b = addDays(a, 6); return `${formatDate(a, locale, { day: 'numeric', month: 'short' })} – ${formatDate(b, locale, { day: 'numeric', month: 'short', year: 'numeric' })}`; })() : `${monthName(locale, anchor.getMonth())} ${anchor.getFullYear()}`;
  const dayEvents = (d: Date) => events.filter((e) => onDay(e, d)).sort((a, b) => +a.start - +b.start);
  const pick = (d: Date) => { setSel(d); if (d.getMonth() !== anchor.getMonth() && view === 'month') { setDir(cmp(d, anchor) < 0 ? -1 : 1); setAnchor(startOfMonth(d)); } };

  const month = (
    <div className="t-month" key={iso(anchor)} data-dir={dir}>
      <div className="t-month__head">{names.map((n) => <span key={n}>{n}</span>)}</div>
      <div className="t-month__grid">
        {monthGrid(anchor, weekStartsOn).map((d, i) => {
          const ev = dayEvents(d); const out = d.getMonth() !== anchor.getMonth();
          return (
            <div key={i} className="t-cell" role="gridcell" tabIndex={0} aria-selected={same(d, sel)} data-out={out || undefined} data-today={same(d, today) || undefined} data-sel={same(d, sel) || undefined}
              style={{ animationDelay: `${(i % 7) * 18 + Math.floor(i / 7) * 24}ms` }}
              onClick={() => pick(d)} onDoubleClick={() => onCreate?.(d)} onKeyDown={(e) => { if (e.key === 'Enter') pick(d); }}>
              <span className="t-cell__n">{d.getDate()}</span>
              <div className="t-cell__ev">
                {ev.slice(0, maxPerDay).map((e) => <button key={e.id} type="button" className="t-chip" data-tone={toneAttr(e.tone)} onClick={(x) => { x.stopPropagation(); onEventClick?.(e); }} title={`${e.title}${e.allDay ? '' : ' · ' + hm(e.start)}`}>{!e.allDay && same(e.start, d) && <i>{hm(e.start)}</i>}<span>{e.title}</span></button>)}
                {ev.length > maxPerDay && <button type="button" className="t-more" onClick={(x) => { x.stopPropagation(); pick(d); }}>+{ev.length - maxPerDay} more</button>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const [h0, h1] = hours; const rowH = 44;
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  const week = (() => {
    const start = weekStart(sel); const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
    return (
      <div className="t-week" key={iso(start)} data-dir={dir}>
        <div className="t-week__head"><span />{days.map((d) => <button key={iso(d)} type="button" data-today={same(d, today) || undefined} data-sel={same(d, sel) || undefined} onClick={() => setSel(d)}><em>{names[(d.getDay() - weekStartsOn + 7) % 7]}</em><b>{d.getDate()}</b></button>)}</div>
        <div className="t-week__body" style={{ height: (h1 - h0 + 1) * rowH }}>
          <div className="t-week__hours">{Array.from({ length: h1 - h0 + 1 }, (_, i) => <span key={i} style={{ height: rowH }}>{pad(h0 + i)}:00</span>)}</div>
          {days.map((d) => {
            const ev = dayEvents(d).filter((e) => !e.allDay);
            // lay overlapping events side-by-side
            const cols: CalEvent[][] = []; const pos = new Map<CalEvent, number>();
            ev.forEach((e) => { let c = cols.findIndex((col) => +col[col.length - 1].end! <= +e.start || +(col[col.length - 1].end ?? col[col.length - 1].start) <= +e.start); if (c < 0) { c = cols.length; cols.push([]); } cols[c].push(e); pos.set(e, c); });
            return (
              <div key={iso(d)} className="t-week__col" data-today={same(d, today) || undefined} onDoubleClick={() => onCreate?.(d)}>
                {Array.from({ length: h1 - h0 + 1 }, (_, i) => <i key={i} style={{ height: rowH }} />)}
                {ev.map((e) => { const s = e.start.getHours() + e.start.getMinutes() / 60, en = e.end ? e.end.getHours() + e.end.getMinutes() / 60 : s + 1; const w = 100 / cols.length;
                  return <button key={e.id} type="button" className="t-block" data-short={(Math.min(en, h1 + 1) - Math.max(s, h0)) * rowH < 40 || undefined} data-tone={toneAttr(e.tone)} onClick={() => onEventClick?.(e)} style={{ top: (Math.max(s, h0) - h0) * rowH, height: Math.max(22, (Math.min(en, h1 + 1) - Math.max(s, h0)) * rowH - 2), left: `calc(${pos.get(e)! * w}% + 2px)`, width: `calc(${w}% - 4px)` }}><b>{e.title}</b><span>{hm(e.start)}{e.end ? ` – ${hm(e.end)}` : ''}</span></button>; })}
                {same(d, today) && now.getHours() >= h0 && now.getHours() <= h1 && <i className="t-now" style={{ top: (now.getHours() + now.getMinutes() / 60 - h0) * rowH }} />}
              </div>
            );
          })}
        </div>
      </div>
    );
  })();

  const agenda = (() => {
    const days = Array.from({ length: 30 }, (_, i) => addDays(sel, i)).filter((d) => dayEvents(d).length);
    return (
      <div className="t-agenda" key="agenda">
        {days.length === 0 && <div className="t-empty">Nothing scheduled in the next 30 days.</div>}
        {days.map((d, i) => (
          <section key={iso(d)} style={{ animationDelay: `${i * 40}ms` }}>
            <header data-today={same(d, today) || undefined}><b>{d.getDate()}</b><span>{formatDate(d, locale, { weekday: 'long', month: 'long' })}</span></header>
            {dayEvents(d).map((e) => <button key={e.id} type="button" className="t-row" data-tone={toneAttr(e.tone)} onClick={() => onEventClick?.(e)}><i /><time>{e.allDay ? 'All day' : hm(e.start)}</time><span>{e.title}</span>{e.end && !e.allDay && <em>{hm(e.start)}–{hm(e.end)}</em>}</button>)}
          </section>
        ))}
      </div>
    );
  })();

  const selEvents = dayEvents(sel);
  return (
    <div className={cx('t-cal', className)}>
      <div className="t-cal__bar">
        <div className="t-cal__nav"><IconButton icon="chevLeft" label="Previous" variant="outline" size="sm" onClick={() => step(-1)} /><IconButton icon="chevRight" label="Next" variant="outline" size="sm" onClick={() => step(1)} /><Button size="sm" onClick={goToday}>Today</Button></div>
        <h3 key={title}>{title}</h3>
        <Segmented size="sm" value={view} onChange={setView} options={[{ value: 'month', label: 'Month' }, { value: 'week', label: 'Week' }, { value: 'agenda', label: 'Agenda' }]} />
      </div>
      <div className="t-cal__main" data-view={view}>
        <div className="t-cal__view" key={view}>{view === 'month' ? month : view === 'week' ? week : agenda}</div>
        {view === 'month' && (
          <aside className="t-cal__side">
            <div className="v-label">{formatDate(sel, locale, { weekday: 'long' })}</div>
            <div className="t-cal__sel" key={iso(sel)}><b>{sel.getDate()}</b><span>{monthName(locale, sel.getMonth())} {sel.getFullYear()}</span></div>
            <div className="t-cal__list">{selEvents.length === 0 ? <p className="t-empty">No events.</p> : selEvents.map((e, i) => <button key={e.id} type="button" className="t-row" data-tone={toneAttr(e.tone)} style={{ animationDelay: `${i * 40}ms` }} onClick={() => onEventClick?.(e)}><i /><time>{e.allDay ? 'All day' : hm(e.start)}</time><span>{e.title}</span></button>)}</div>
            {onCreate && <Button size="sm" icon="plus" block onClick={() => onCreate(sel)}>Add event</Button>}
          </aside>
        )}
      </div>
    </div>
  );
}

/* ================================================================== WeekStrip */
export function WeekStrip({ value, defaultValue, onChange, marked, locale = 'en-GB', weekStartsOn = 1 }: { value?: Date; defaultValue?: Date; onChange?: (d: Date) => void; marked?: (d: Date) => boolean; locale?: string; weekStartsOn?: 0 | 1 }) {
  const today = day0(new Date());
  const [v, set] = useControllable<Date>(value, defaultValue ?? today, onChange);
  const start = addDays(v, -((v.getDay() - weekStartsOn + 7) % 7));
  const names = weekdayNames(locale, weekStartsOn);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  return (
    <div className="t-strip">
      <IconButton icon="chevLeft" label="Previous week" size="sm" onClick={() => set(addDays(v, -7))} />
      <div key={iso(start)} className="t-strip__days" role="group">
        {days.map((d, i) => (
          <button key={iso(d)} type="button" aria-pressed={same(d, v)} data-today={same(d, today) || undefined} data-marked={marked?.(d) || undefined} onClick={() => set(d)} style={{ animationDelay: `${i * 30}ms` }}>
            <em>{names[i]}</em><b>{d.getDate()}</b><i />
          </button>
        ))}
      </div>
      <IconButton icon="chevRight" label="Next week" size="sm" onClick={() => set(addDays(v, 7))} />
    </div>
  );
}

/* ================================================================== Countdown */
function Digits({ value, len = 2 }: { value: number; len?: number }) {
  const s = pad(value, len);
  return <span className="t-digits">{[...s].map((c, i) => <span key={i} className="t-digit"><span key={c} className="t-digit__c">{c}</span></span>)}</span>;
}
export function Countdown({ to, onComplete, units = ['d', 'h', 'm', 's'], label }: { to: Date; onComplete?: () => void; units?: Array<'d' | 'h' | 'm' | 's'>; label?: ReactNode }) {
  const [now, setNow] = useState(Date.now());
  const done = useRef(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  const left = Math.max(0, Math.floor((+to - now) / 1000));
  useEffect(() => { if (left === 0 && !done.current) { done.current = true; onComplete?.(); } }, [left, onComplete]);
  const parts = { d: Math.floor(left / 86400), h: Math.floor((left % 86400) / 3600), m: Math.floor((left % 3600) / 60), s: left % 60 };
  const names = { d: 'days', h: 'hours', m: 'minutes', s: 'seconds' };
  return (
    <div className="t-count" role="timer" aria-label={`${parts.d} days ${parts.h} hours ${parts.m} minutes ${parts.s} seconds left`}>
      {label && <div className="v-label">{label}</div>}
      <div className="t-count__row">{units.map((u, i) => (
        <div key={u} className="t-count__u"><Digits value={parts[u]} len={u === 'd' ? Math.max(2, String(parts.d).length) : 2} /><span>{names[u]}</span>{i < units.length - 1 && <i>:</i>}</div>
      ))}</div>
    </div>
  );
}

/* ================================================================ Stopwatch */
const fmtMs = (ms: number) => `${pad(ms / 60000)}:${pad((ms / 1000) % 60)}.${pad((ms % 1000) / 10)}`;
export function Stopwatch() {
  const [ms, setMs] = useState(0); const [run, setRun] = useState(false); const [laps, setLaps] = useState<number[]>([]);
  const base = useRef(0);
  useEffect(() => { if (!run) return; const t0 = performance.now() - ms; let raf = 0; const tick = () => { setMs(performance.now() - t0); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf); }, [run]); // eslint-disable-line
  return (
    <div className="t-sw">
      <div className="t-sw__t" data-run={run || undefined}>{fmtMs(ms)}</div>
      <div className="t-sw__b">
        <Button variant={run ? 'outline' : 'primary'} icon={run ? 'minus' : 'play'} onClick={() => setRun(!run)}>{run ? 'Pause' : ms ? 'Resume' : 'Start'}</Button>
        <Button icon="flag" disabled={!run} onClick={() => { setLaps([ms, ...laps]); }}>Lap</Button>
        <Button variant="ghost" disabled={!ms} onClick={() => { setRun(false); setMs(0); setLaps([]); base.current = 0; }}>Reset</Button>
      </div>
      {laps.length > 0 && <ol className="t-laps">{laps.map((l, i) => { const prev = laps[i + 1] ?? 0; return <li key={laps.length - i}><span>Lap {laps.length - i}</span><b>{fmtMs(l - prev)}</b><em>{fmtMs(l)}</em></li>; })}</ol>}
    </div>
  );
}

/* ===================================================================== Timer */
export function Timer({ seconds = 25 * 60, onComplete, presets = [5, 15, 25, 50], tone }: { seconds?: number; onComplete?: () => void; presets?: number[]; tone?: Tone }) {
  const [total, setTotal] = useState(seconds); const [left, setLeft] = useState(seconds); const [run, setRun] = useState(false);
  useEffect(() => { if (!run) return; const end = Date.now() + left * 1000; const t = setInterval(() => { const l = Math.max(0, Math.ceil((end - Date.now()) / 1000)); setLeft(l); if (l === 0) { setRun(false); onComplete?.(); } }, 200); return () => clearInterval(t); }, [run]); // eslint-disable-line
  const set = (m: number) => { setRun(false); setTotal(m * 60); setLeft(m * 60); };
  const adj = (d: number) => { const n = Math.max(60, total + d); setTotal(n); setLeft(n); setRun(false); };
  return (
    <div className="t-timer" data-tone={toneAttr(tone)} data-run={run || undefined} data-done={left === 0 || undefined}>
      <div className="t-timer__top"><div className="t-timer__time" role="timer"><Digits value={Math.floor(left / 60)} /><i>:</i><Digits value={left % 60} /></div>
        <div className="t-timer__adj"><IconButton icon="plus" label="Add a minute" size="xs" variant="outline" onClick={() => adj(60)} /><IconButton icon="minus" label="Remove a minute" size="xs" variant="outline" onClick={() => adj(-60)} /></div></div>
      <div className="t-timer__bar"><i style={{ width: ((total - left) / total) * 100 + '%' }} /></div>
      <div className="t-timer__row">
        <Button variant="accent" icon={run ? 'minus' : 'play'} onClick={() => (left === 0 ? setLeft(total) : setRun(!run))}>{run ? 'Pause' : left === 0 ? 'Again' : 'Start'}</Button>
        <Button variant="ghost" icon="refresh" onClick={() => { setRun(false); setLeft(total); }}>Reset</Button>
        <span className="t-timer__p">{presets.map((m) => <button key={m} type="button" aria-pressed={total === m * 60} onClick={() => set(m)}>{m}m</button>)}</span>
      </div>
    </div>
  );
}

/* ====================================================================== Clock */
export function Clock({ size = 160, timeZone, label, seconds = true }: { size?: number; timeZone?: string; label?: ReactNode; seconds?: boolean }) {
  const [t, setT] = useState(new Date());
  useEffect(() => { const i = setInterval(() => setT(new Date()), 1000 / 12); return () => clearInterval(i); }, []);
  const parts = timeZone ? new Intl.DateTimeFormat('en-GB', { timeZone, hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false }).formatToParts(t).reduce((a, p) => ({ ...a, [p.type]: +p.value }), {} as Record<string, number>) : { hour: t.getHours(), minute: t.getMinutes(), second: t.getSeconds() };
  const s = parts.second + (t.getMilliseconds() / 1000), m = parts.minute + s / 60, h = (parts.hour % 12) + m / 60;
  const c = size / 2, hand = (deg: number, len: number, w: number, color: string) => <line x1={c} y1={c} x2={c + Math.sin((deg * Math.PI) / 180) * len} y2={c - Math.cos((deg * Math.PI) / 180) * len} stroke={color} strokeWidth={w} strokeLinecap="butt" />;
  return (
    <div className="t-clock" role="img" aria-label={`${pad(parts.hour)}:${pad(parts.minute)}`}>
      <svg width={size} height={size}>
        <rect x={0.5} y={0.5} width={size - 1} height={size - 1} fill="var(--paper)" stroke="var(--ink)" />
        {Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * 2 * Math.PI, big = i % 5 === 0, r0 = c - (big ? 14 : 8), r1 = c - 5; return <line key={i} x1={c + Math.sin(a) * r0} y1={c - Math.cos(a) * r0} x2={c + Math.sin(a) * r1} y2={c - Math.cos(a) * r1} stroke={big ? 'var(--ink)' : 'var(--g-300)'} strokeWidth={big ? 2 : 1} />; })}
        {hand(h * 30, c * 0.45, 3.5, 'var(--ink)')}{hand(m * 6, c * 0.7, 2.5, 'var(--ink)')}{seconds && hand(s * 6, c * 0.78, 1.25, 'var(--accent)')}
        <rect x={c - 4} y={c - 4} width={8} height={8} fill="var(--accent)" />
      </svg>
      {label && <span className="v-label">{label}</span>}
    </div>
  );
}
export function DigitalClock({ timeZone, label, seconds = true, hour12 }: { timeZone?: string; label?: ReactNode; seconds?: boolean; hour12?: boolean }) {
  const [t, setT] = useState(new Date());
  useEffect(() => { const i = setInterval(() => setT(new Date()), 1000); return () => clearInterval(i); }, []);
  const f = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', second: seconds ? '2-digit' : undefined, hour12 }).format(t);
  const [main, ap] = f.split(' ');
  return <div className="t-dclock">{label && <span className="v-label">{label}</span>}<b>{[...main].map((c, i) => c === ':' ? <i key={i}>:</i> : <span key={i + c}>{c}</span>)}{ap && <em>{ap}</em>}</b><small>{new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'short', day: 'numeric', month: 'short' }).format(t)}</small></div>;
}

/* ============================================================== RelativeTime */
export function RelativeTime({ date, locale = 'en' }: { date: Date; locale?: string }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 15000); return () => clearInterval(t); }, []);
  const diff = (+date - Date.now()) / 1000; const a = Math.abs(diff);
  const [v, u]: [number, Intl.RelativeTimeFormatUnit] = a < 45 ? [0, 'second'] : a < 3600 ? [Math.round(diff / 60), 'minute'] : a < 86400 ? [Math.round(diff / 3600), 'hour'] : a < 2592000 ? [Math.round(diff / 86400), 'day'] : [Math.round(diff / 2592000), 'month'];
  const text = a < 45 ? 'just now' : new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(v, u);
  return <time className="t-rel" dateTime={date.toISOString()} title={date.toLocaleString(locale)}>{text}</time>;
}

/* ============================================================ DateTimePicker */
export function DateTimePicker({ value, defaultValue, onChange, locale = 'en-GB', size = 'md', placeholder = 'Pick date & time', minuteStep = 5 }: { value?: Date | null; defaultValue?: Date | null; onChange?: (d: Date | null) => void; locale?: string; size?: Size; placeholder?: string; minuteStep?: number }) {
  const [v, set] = useControllable<Date | null>(value, defaultValue ?? null, onChange);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const base = v ?? new Date();
  const put = (d: Date) => { const n = new Date(d); n.setHours(base.getHours(), base.getMinutes(), 0, 0); set(n); };
  return (
    <div className="v-datepicker">
      <button ref={ref} type="button" className={cx('v-input v-select__btn', `v-input--${size}`)} data-open={open || undefined} onClick={() => setOpen(!open)} aria-haspopup="dialog" aria-expanded={open}>
        <span className="v-input__ico v-input__adorn"><Icon name="calendar" /></span>
        <span className="v-select__val" style={{ paddingLeft: 8 }}>{v ? <span style={{ fontFamily: 'var(--mono)', fontSize: '0.92em' }}>{formatDate(v, locale)} · {hm(v)}</span> : <span className="v-select__ph">{placeholder}</span>}</span>
        <Icon name="chevDown" className="v-select__chev" /><i className="v-input__bar" />
      </button>
      <Floating anchor={ref} open={open} onClose={() => setOpen(false)} className="v-menu-surface v-cal-pop" role="dialog">
        <div className="t-dtp"><Calendar value={v} locale={locale} showToday={false} autoFocus onSelect={put} /><div className="t-dtp__time"><div className="v-label">Time</div><TimeColumns h={base.getHours()} m={base.getMinutes()} step={minuteStep} onPick={(h, m) => { const n = new Date(base); n.setHours(h, m, 0, 0); set(n); }} /></div></div>
        <div className="t-dtp__foot"><Button size="sm" variant="ghost" onClick={() => { set(null); setOpen(false); }}>Clear</Button><Button size="sm" variant="primary" onClick={() => setOpen(false)}>Done</Button></div>
      </Floating>
    </div>
  );
}

/* ============================================================= DurationInput */
export function DurationInput({ value, defaultValue = 5400, onChange, units = ['h', 'm', 's'], size = 'md' }: { value?: number; defaultValue?: number; onChange?: (s: number) => void; units?: Array<'h' | 'm' | 's'>; size?: Size }) {
  const [v, set] = useControllable(value, defaultValue, onChange);
  const parts = { h: Math.floor(v / 3600), m: Math.floor((v % 3600) / 60), s: v % 60 };
  const mult = { h: 3600, m: 60, s: 1 }; const max = { h: 99, m: 59, s: 59 };
  const upd = (u: 'h' | 'm' | 's', n: number) => set(v + (Math.min(max[u], Math.max(0, n)) - parts[u]) * mult[u]);
  return (
    <div className={cx('v-input t-dur', `v-input--${size}`)}>
      <span className="v-input__ico v-input__adorn"><Icon name="clock" /></span>
      {units.map((u) => (
        <label key={u}><input inputMode="numeric" aria-label={u === 'h' ? 'Hours' : u === 'm' ? 'Minutes' : 'Seconds'} value={pad(parts[u])} onFocus={(e) => e.target.select()}
          onChange={(e) => { const n = parseInt(e.target.value.replace(/\D/g, '').slice(-2) || '0', 10); upd(u, n); }}
          onKeyDown={(e) => { if (e.key === 'ArrowUp') { e.preventDefault(); upd(u, parts[u] + 1); } if (e.key === 'ArrowDown') { e.preventDefault(); upd(u, parts[u] - 1); } }} /><span>{u}</span></label>
      ))}
      <i className="v-input__bar" />
    </div>
  );
}

/* ==================================================================== Gantt */
export interface GanttTask { id: string; name: string; start: Date; end: Date; progress?: number; tone?: Tone; group?: string }
export function Gantt({ tasks, dayWidth = 34, className }: { tasks: GanttTask[]; dayWidth?: number; className?: string }) {
  const today = day0(new Date());
  const min = day0(new Date(Math.min(...tasks.map((t) => +t.start)))), max = day0(new Date(Math.max(...tasks.map((t) => +t.end))));
  const from = addDays(min, -2); const n = Math.round((+max - +from) / 864e5) + 4;
  const days = Array.from({ length: n }, (_, i) => addDays(from, i));
  const off = (d: Date) => Math.round((+day0(d) - +from) / 864e5);
  const [hov, setHov] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const el = scroller.current; if (el) el.scrollLeft = Math.max(0, off(today) * dayWidth - el.clientWidth / 3); }, []); // eslint-disable-line
  return (
    <div className={cx('t-gantt', className)}>
      <div className="t-gantt__names"><div className="t-gantt__corner">Task</div>{tasks.map((t) => <div key={t.id} data-hov={hov === t.id || undefined} onPointerEnter={() => setHov(t.id)} onPointerLeave={() => setHov(null)}>{t.name}</div>)}</div>
      <div className="t-gantt__scroll" ref={scroller}><div style={{ width: n * dayWidth }}>
        <div className="t-gantt__head">{days.map((d) => <span key={+d} data-we={[0, 6].includes(d.getDay()) || undefined} data-today={same(d, today) || undefined} style={{ width: dayWidth }}>{d.getDate() === 1 || d === days[0] ? <em>{d.toLocaleString('en', { month: 'short' })}</em> : null}<b>{d.getDate()}</b></span>)}</div>
        <div className="t-gantt__body" style={{ backgroundSize: `${dayWidth}px 100%` }}>
          {off(today) >= 0 && off(today) < n && <i className="t-gantt__today" style={{ left: off(today) * dayWidth + dayWidth / 2 }} />}
          {tasks.map((t, i) => (
            <div key={t.id} className="t-gantt__row" data-hov={hov === t.id || undefined} onPointerEnter={() => setHov(t.id)} onPointerLeave={() => setHov(null)}>
              <div className="t-gantt__bar" data-tone={toneAttr(t.tone)} style={{ left: off(t.start) * dayWidth, width: (off(t.end) - off(t.start) + 1) * dayWidth - 2, animationDelay: `${i * 50}ms` }} title={`${t.name}: ${formatDate(t.start, 'en-GB')} → ${formatDate(t.end, 'en-GB')}${t.progress != null ? ` · ${t.progress}%` : ''}`}>
                {t.progress != null && <i style={{ width: t.progress + '%' }} />}<span>{t.progress != null ? t.progress + '%' : ''}</span>
              </div>
            </div>
          ))}
        </div>
      </div></div>
    </div>
  );
}

/* =========================================================== AvailabilityGrid */
export function AvailabilityGrid({ value, defaultValue = [], onChange, hours = [8, 20], locale = 'en-GB', weekStartsOn = 1 }: { value?: string[]; defaultValue?: string[]; onChange?: (v: string[]) => void; hours?: [number, number]; locale?: string; weekStartsOn?: 0 | 1 }) {
  const [v, set] = useControllable(value, defaultValue, onChange);
  const drag = useRef<null | boolean>(null);
  const names = weekdayNames(locale, weekStartsOn);
  const rows = Array.from({ length: hours[1] - hours[0] }, (_, i) => hours[0] + i);
  const toggle = (k: string, on: boolean) => set(on ? (v.includes(k) ? v : [...v, k]) : v.filter((x) => x !== k));
  useEffect(() => { const up = () => (drag.current = null); window.addEventListener('pointerup', up); return () => window.removeEventListener('pointerup', up); }, []);
  return (
    <div className="t-avail" onPointerLeave={() => undefined}>
      <div className="t-avail__grid" style={{ gridTemplateColumns: '40px repeat(7, 1fr)' }}>
        <span />{names.map((n) => <span key={n} className="t-avail__d">{n}</span>)}
        {rows.map((h) => (
          <div key={h} style={{ display: 'contents' }}>
            <span className="t-avail__h">{pad(h)}</span>
            {names.map((_, d) => { const k = `${d}-${h}`; const on = v.includes(k); return <button key={k} type="button" aria-pressed={on} aria-label={`${names[d]} ${pad(h)}:00`} onPointerDown={(e) => { e.preventDefault(); drag.current = !on; toggle(k, !on); }} onPointerEnter={() => drag.current !== null && toggle(k, drag.current)} onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && toggle(k, !on)} />; })}
          </div>
        ))}
      </div>
      <div className="t-avail__foot"><span>{v.length} hours selected</span><Button size="xs" variant="ghost" onClick={() => set([])}>Clear</Button></div>
    </div>
  );
}

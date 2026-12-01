import { forwardRef, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx, Floating, useControllable, type Size } from './utils';
import { Icon } from './Icon';
import { Button, IconButton } from './Button';
import { addDays, addMonths, between, cmp, day0, formatDate, iso, monthGrid, monthName, parseDate, same, startOfMonth, weekdayNames } from './dates';
import './datetime.css';

/* ======================================================================
   1. DateField — the NATIVE <input type="date|time|datetime-local|month|week">
   restyled. This is the "odd" one: the browser draws the segments and the
   calendar glyph itself, so we reach in with ::-webkit-datetime-edit-* pseudo
   elements (Chromium / Safari) and colour-scheme (Firefox + the OS popup).
   See datetime.css for the full list of pseudo-elements.
   ====================================================================== */
export interface DateFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> { type?: 'date' | 'time' | 'datetime-local' | 'month' | 'week'; size?: Size; status?: 'ok' | 'bad' }
export const DateField = forwardRef<HTMLInputElement, DateFieldProps>(function DateField({ type = 'date', size = 'md', status, disabled, className, ...rest }, ref) {
  return (
    <div className={cx('v-input v-datefield', `v-input--${size}`)} data-status={status} data-disabled={disabled || undefined}>
      <input ref={ref} type={type} disabled={disabled} className={cx('v-input__el', className)} {...rest} />
      <i className="v-input__bar" />
    </div>
  );
});

/* ======================================================================
   2. Calendar — fully custom, so every pixel is ours.
   ====================================================================== */
export interface DateRange { from: Date | null; to: Date | null }
export interface CalendarProps {
  value?: Date | null; range?: DateRange; onSelect?: (d: Date) => void; onHoverDay?: (d: Date | null) => void; hoverDay?: Date | null;
  month?: Date; onMonthChange?: (d: Date) => void; months?: 1 | 2; min?: Date; max?: Date; isDisabled?: (d: Date) => boolean; marked?: (d: Date) => boolean;
  locale?: string; weekStartsOn?: 0 | 1; showToday?: boolean; weekNumbers?: boolean; autoFocus?: boolean; className?: string;
}
const weekNo = (d: Date) => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); return Math.ceil(((+t - +Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); };

export function Calendar({ value, range, onSelect, onHoverDay, hoverDay, month, onMonthChange, months = 1, min, max, isDisabled, marked, locale = 'en-GB', weekStartsOn = 1, showToday = true, weekNumbers, autoFocus, className }: CalendarProps) {
  const today = useMemo(() => day0(new Date()), []);
  const [view, setView] = useControllable<Date>(month, startOfMonth(value ?? range?.from ?? today), onMonthChange);
  const [mode, setMode] = useState<'days' | 'months' | 'years'>('days');
  const [dir, setDir] = useState<1 | -1>(1);
  const [focus, setFocus] = useState<Date>(value ?? range?.from ?? today);
  const root = useRef<HTMLDivElement>(null);
  const wantFocus = useRef(!!autoFocus);
  const go = (n: number) => { setDir(n > 0 ? 1 : -1); setView(addMonths(view, n)); };
  const dis = (d: Date) => (min && cmp(d, min) < 0) || (max && cmp(d, max) > 0) || !!isDisabled?.(d);
  const names = useMemo(() => weekdayNames(locale, weekStartsOn), [locale, weekStartsOn]);
  const fmtTitle = (d: Date) => `${monthName(locale, d.getMonth())} ${d.getFullYear()}`;

  const move = (d: Date) => {
    setFocus(d); wantFocus.current = true;
    if (cmp(d, view) < 0) { setDir(-1); setView(startOfMonth(d)); }
    else if (cmp(d, addDays(addMonths(view, months), -1)) > 0) { setDir(1); setView(startOfMonth(addMonths(d, -(months - 1)))); }
  };
  useEffect(() => { if (wantFocus.current && mode === 'days') { root.current?.querySelector<HTMLElement>(`[data-date="${iso(focus)}"]`)?.focus(); wantFocus.current = false; } });
  const onKey = (e: React.KeyboardEvent) => {
    const k = e.key; const map: Record<string, Date> = { ArrowLeft: addDays(focus, -1), ArrowRight: addDays(focus, 1), ArrowUp: addDays(focus, -7), ArrowDown: addDays(focus, 7), PageUp: addMonths(focus, -1), PageDown: addMonths(focus, 1), Home: addDays(focus, -((focus.getDay() - weekStartsOn + 7) % 7)), End: addDays(focus, 6 - ((focus.getDay() - weekStartsOn + 7) % 7)) };
    if (map[k]) { e.preventDefault(); move(map[k]); }
  };

  const inRange = (d: Date) => {
    if (!range?.from) return false; const end = range.to ?? hoverDay; if (!end) return false;
    const [a, b] = cmp(range.from, end) <= 0 ? [range.from, end] : [end, range.from]; return between(d, a, b);
  };
  const edge = (d: Date) => {
    if (!range?.from) return undefined; const end = range.to ?? hoverDay ?? range.from; const [a, b] = cmp(range.from, end) <= 0 ? [range.from, end] : [end, range.from];
    return same(d, a) ? (same(a, b) ? 'both' : 'start') : same(d, b) ? 'end' : undefined;
  };

  const renderMonth = (m: Date, key: number) => {
    const cells = monthGrid(m, weekStartsOn);
    return (
      <div className="v-cal__month" key={key}>
        {months > 1 && <div className="v-cal__mtitle">{fmtTitle(m)}</div>}
        <div className="v-cal__head" style={weekNumbers ? { gridTemplateColumns: '28px repeat(7,1fr)' } : undefined}>{weekNumbers && <span />}{names.map((n, i) => <span key={i}>{n}</span>)}</div>
        <div className="v-cal__grid" role="grid" style={weekNumbers ? { gridTemplateColumns: '28px repeat(7,1fr)' } : undefined}>
          {cells.map((d, i) => {
            const out = d.getMonth() !== m.getMonth();
            const isSel = same(d, value) || (!!range && !!edge(d));
            const e = range ? edge(d) : undefined;
            const hide = out && months > 1; // in two-up view, blank the spill-over days
            return (
              <span key={i} style={{ display: 'contents' }}>
                {weekNumbers && i % 7 === 0 && <span className="v-cal__wk">{weekNo(addDays(d, 3))}</span>}
                {hide ? <span /> : (
                  <button type="button" role="gridcell" data-date={iso(d)} tabIndex={same(d, focus) && !out ? 0 : -1} disabled={dis(d)} aria-selected={isSel} aria-current={same(d, today) ? 'date' : undefined} aria-label={formatDate(d, locale, { dateStyle: 'full' })}
                    className="v-cal__day" data-out={out || undefined} data-today={same(d, today) || undefined} data-sel={(!range && isSel) || undefined} data-in={(range && inRange(d)) || undefined} data-edge={e} data-marked={marked?.(d) || undefined}
                    onClick={() => { setFocus(d); if (out) { setDir(cmp(d, m) < 0 ? -1 : 1); setView(startOfMonth(d)); } onSelect?.(d); }}
                    onMouseEnter={() => onHoverDay?.(d)} onMouseLeave={() => onHoverDay?.(null)} onFocus={() => setFocus(d)}>
                    <span>{d.getDate()}</span>
                  </button>
                )}
              </span>
            );
          })}
        </div>
      </div>
    );
  };

  const yearBase = Math.floor(view.getFullYear() / 12) * 12;
  const title = mode === 'days' ? (months === 1 ? fmtTitle(view) : `${monthName(locale, view.getMonth(), 'short')} – ${fmtTitle(addMonths(view, months - 1))}`) : mode === 'months' ? String(view.getFullYear()) : `${yearBase} – ${yearBase + 11}`;
  return (
    <div ref={root} className={cx('v-cal', className)} data-months={months} onKeyDown={onKey}>
      <div className="v-cal__bar">
        <IconButton icon="chevLeft" label="Previous" size="sm" onClick={() => mode === 'days' ? go(-1) : mode === 'months' ? (setDir(-1), setView(addMonths(view, -12))) : (setDir(-1), setView(addMonths(view, -144)))} />
        <button type="button" className="v-cal__title" onClick={() => setMode(mode === 'days' ? 'months' : mode === 'months' ? 'years' : 'days')} aria-live="polite">
          <span key={title}>{title}</span><Icon name="chevDown" size={12} data-up={mode !== 'days' || undefined} />
        </button>
        <IconButton icon="chevRight" label="Next" size="sm" onClick={() => mode === 'days' ? go(1) : mode === 'months' ? (setDir(1), setView(addMonths(view, 12))) : (setDir(1), setView(addMonths(view, 144)))} />
      </div>
      <div className="v-cal__body">
        {mode === 'days' && <div key={iso(view)} className="v-cal__months" data-dir={dir}>{Array.from({ length: months }, (_, i) => renderMonth(addMonths(view, i), i))}</div>}
        {mode === 'months' && (
          <div className="v-cal__pick" key="m">{Array.from({ length: 12 }, (_, i) => (
            <button key={i} type="button" data-sel={i === view.getMonth() || undefined} data-today={(today.getMonth() === i && today.getFullYear() === view.getFullYear()) || undefined} onClick={() => { setView(new Date(view.getFullYear(), i, 1)); setMode('days'); }}>{monthName(locale, i, 'short')}</button>
          ))}</div>
        )}
        {mode === 'years' && (
          <div className="v-cal__pick" key="y">{Array.from({ length: 12 }, (_, i) => yearBase + i).map((y) => (
            <button key={y} type="button" data-sel={y === view.getFullYear() || undefined} data-today={y === today.getFullYear() || undefined} onClick={() => { setView(new Date(y, view.getMonth(), 1)); setMode('months'); }}>{y}</button>
          ))}</div>
        )}
      </div>
      {showToday && mode === 'days' && (
        <div className="v-cal__foot">
          <Button variant="link" size="sm" onClick={() => { setDir(cmp(today, view) < 0 ? -1 : 1); setView(startOfMonth(today)); setFocus(today); onSelect?.(today); }}>Today</Button>
        </div>
      )}
    </div>
  );
}

/* ======================================================================
   3. DatePicker — typeable input + popup calendar
   ====================================================================== */
export interface DatePickerProps { value?: Date | null; defaultValue?: Date | null; onChange?: (d: Date | null) => void; placeholder?: string; locale?: string; min?: Date; max?: Date; size?: Size; disabled?: boolean; status?: 'ok' | 'bad'; clearable?: boolean; id?: string; marked?: (d: Date) => boolean; weekStartsOn?: 0 | 1; weekNumbers?: boolean; format?: Intl.DateTimeFormatOptions }
export function DatePicker({ value, defaultValue = null, onChange, placeholder = 'Pick a date', locale = 'en-GB', min, max, size = 'md', disabled, status, clearable = true, id, marked, weekStartsOn, weekNumbers, format }: DatePickerProps) {
  const [val, setVal] = useControllable<Date | null>(value, defaultValue, onChange);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(formatDate(val, locale, format));
  const [bad, setBad] = useState(false);
  const wrap = useRef<HTMLDivElement>(null); const inp = useRef<HTMLInputElement>(null);
  useEffect(() => { setText(formatDate(val, locale, format)); setBad(false); }, [val, locale]); // eslint-disable-line
  const commit = () => {
    if (!text.trim()) { setVal(null); setBad(false); return; }
    const d = parseDate(text, locale);
    if (!d || (min && cmp(d, min) < 0) || (max && cmp(d, max) > 0)) { setBad(true); return; }
    setBad(false); setVal(d); setText(formatDate(d, locale, format));
  };
  return (
    <div className="v-datepicker">
      <div ref={wrap} className={cx('v-input', `v-input--${size}`)} data-status={bad ? 'bad' : status} data-disabled={disabled || undefined} data-open={open || undefined} key={bad ? 'b' : 'g'}>
        <span className="v-input__ico v-input__adorn"><Icon name="calendar" /></span>
        <input ref={inp} id={id} className="v-input__el" disabled={disabled} placeholder={placeholder} value={text} autoComplete="off" role="combobox" aria-haspopup="dialog" aria-expanded={open}
          onChange={(e) => { setText(e.target.value); setBad(false); }} onBlur={commit}
          onKeyDown={(e) => { if (e.key === 'Enter') { commit(); setOpen(false); } if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); } }} />
        {clearable && <button type="button" tabIndex={-1} aria-label="Clear" className="v-input__clear" data-show={(!!val && !disabled) || undefined} onMouseDown={(e) => e.preventDefault()} onClick={() => setVal(null)}><Icon name="x" size={12} /></button>}
        <button type="button" disabled={disabled} className="v-input__btn" style={{ marginRight: 8 }} aria-label="Open calendar" onClick={() => setOpen((o) => !o)}><Icon name="chevDown" size={14} style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform var(--d3) var(--ease)' }} /></button>
        <i className="v-input__bar" />
      </div>
      <Floating anchor={wrap} open={open} onClose={() => setOpen(false)} className="v-menu-surface v-cal-pop" role="dialog">
        <Calendar value={val} locale={locale} min={min} max={max} marked={marked} weekStartsOn={weekStartsOn} weekNumbers={weekNumbers} autoFocus onSelect={(d) => { setVal(d); setOpen(false); inp.current?.focus(); }} />
      </Floating>
    </div>
  );
}

/* ======================================================================
   4. DateRangePicker — two months, hover preview, presets
   ====================================================================== */
export function DateRangePicker({ value, defaultValue, onChange, locale = 'en-GB', min, max, size = 'md', placeholder = 'Select a range', presets = true, weekStartsOn }: { value?: DateRange; defaultValue?: DateRange; onChange?: (r: DateRange) => void; locale?: string; min?: Date; max?: Date; size?: Size; placeholder?: string; presets?: boolean; weekStartsOn?: 0 | 1 }) {
  const [val, setVal] = useControllable<DateRange>(value, defaultValue ?? { from: null, to: null }, onChange);
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<Date | null>(null);
  const [month, setMonth] = useState(startOfMonth(val.from ?? new Date()));
  const btn = useRef<HTMLButtonElement>(null);
  const [wide, setWide] = useState(true);
  useEffect(() => { const m = matchMedia('(max-width: 700px)'); const f = () => setWide(!m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  const pick = (d: Date) => {
    if (!val.from || val.to) { setVal({ from: d, to: null }); return; }
    const r = cmp(d, val.from) < 0 ? { from: d, to: val.from } : { from: val.from, to: d };
    setVal(r); setHover(null); setOpen(false);
  };
  const t = day0(new Date());
  const P: Array<[string, DateRange]> = [['Today', { from: t, to: t }], ['Last 7 days', { from: addDays(t, -6), to: t }], ['Last 30 days', { from: addDays(t, -29), to: t }], ['This month', { from: startOfMonth(t), to: addDays(startOfMonth(addMonths(t, 1)), -1) }]];
  const short: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
  const label = val.from ? `${formatDate(val.from, locale, val.to && val.from.getFullYear() !== val.to.getFullYear() ? { ...short, year: 'numeric' } : short)} → ${val.to ? formatDate(val.to, locale, { ...short, year: 'numeric' }) : '…'}` : '';
  return (
    <div className="v-datepicker">
      <button ref={btn} type="button" className={cx('v-input v-select__btn', `v-input--${size}`)} data-open={open || undefined} onClick={() => setOpen((o) => !o)} aria-haspopup="dialog" aria-expanded={open}>
        <span className="v-input__ico v-input__adorn"><Icon name="calendar" /></span>
        <span className="v-select__val" style={{ paddingLeft: 8 }}>{label ? <span className="v-num" style={{ fontFamily: 'var(--mono)', fontSize: '0.9em' }}>{label}</span> : <span className="v-select__ph">{placeholder}</span>}</span>
        <Icon name="chevDown" className="v-select__chev" /><i className="v-input__bar" />
      </button>
      <Floating anchor={btn} open={open} onClose={() => setOpen(false)} className="v-menu-surface v-cal-pop" role="dialog">
        <div className="v-rangepop">
          {presets && wide && (
            <div className="v-rangepop__presets">
              <div className="v-label">Quick pick</div>
              {P.map(([l, r]) => <button key={l} type="button" onClick={() => { setVal(r); setMonth(startOfMonth(r.from!)); setOpen(false); }} data-on={same(val.from, r.from) && same(val.to, r.to) || undefined}>{l}</button>)}
              <button type="button" className="v-rangepop__clear" onClick={() => setVal({ from: null, to: null })}>Clear</button>
            </div>
          )}
          <Calendar months={wide ? 2 : 1} range={val} hoverDay={val.from && !val.to ? hover : null} onHoverDay={setHover} onSelect={pick} month={month} onMonthChange={setMonth} min={min} max={max} locale={locale} weekStartsOn={weekStartsOn} showToday={false} autoFocus />
        </div>
      </Floating>
    </div>
  );
}

/* ======================================================================
   5. TimeField — segmented spinbuttons + popup column picker
   ====================================================================== */
export function TimeField({ value, defaultValue = '09:30', onChange, size = 'md', hour12 = false, minuteStep = 5, disabled, status, seconds }: { value?: string; defaultValue?: string; onChange?: (v: string) => void; size?: Size; hour12?: boolean; minuteStep?: number; disabled?: boolean; status?: 'ok' | 'bad'; seconds?: boolean }) {
  const [val, setVal] = useControllable(value, defaultValue, onChange);
  const [h, m] = val.split(':').map(Number);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const segs = useRef<Array<HTMLDivElement | null>>([]);
  const buf = useRef({ s: '', t: 0 });
  const set = (nh: number, nm: number) => setVal(`${String((nh + 24) % 24).padStart(2, '0')}:${String((nm + 60) % 60).padStart(2, '0')}`);
  const dispH = hour12 ? (h % 12 === 0 ? 12 : h % 12) : h;
  const seg = (i: 0 | 1 | 2, label: string, text: string) => (
    <div key={i} ref={(el) => { segs.current[i] = el; }} role="spinbutton" tabIndex={disabled ? -1 : 0} aria-label={label} aria-valuetext={text} className="v-time__seg"
      onKeyDown={(e) => {
        const k = e.key;
        if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); const d = k === 'ArrowUp' ? 1 : -1; if (i === 0) set(h + d, m); else if (i === 1) set(h, m + d * (e.shiftKey ? minuteStep : 1)); else set(h + 12, m); }
        else if (k === 'ArrowLeft') { e.preventDefault(); segs.current[Math.max(0, i - 1)]?.focus(); }
        else if (k === 'ArrowRight') { e.preventDefault(); segs.current[Math.min((hour12 ? 2 : 1), i + 1)]?.focus(); }
        else if (/^\d$/.test(k) && i < 2) {
          e.preventDefault(); window.clearTimeout(buf.current.t); buf.current.s += k; buf.current.t = window.setTimeout(() => (buf.current.s = ''), 1200);
          let n = +buf.current.s; const lim = i === 0 ? 23 : 59;
          if (n > lim) { buf.current.s = k; n = +k; }
          if (i === 0) set(hour12 && h >= 12 && n < 12 ? n + 12 : n, m); else set(h, n);
          if (buf.current.s.length >= 2 || n * 10 > lim) { buf.current.s = ''; segs.current[i + 1]?.focus(); }
        } else if (i === 2 && (k === 'a' || k === 'p')) { e.preventDefault(); set(k === 'a' ? h % 12 : (h % 12) + 12, m); }
      }}
      onFocus={() => { buf.current.s = ''; }}>{text}</div>
  );
  return (
    <div className="v-timewrap">
      <div ref={wrap} className={cx('v-input v-time', `v-input--${size}`)} data-status={status} data-disabled={disabled || undefined}>
        <span className="v-input__ico v-input__adorn"><Icon name="clock" /></span>
        <div className="v-time__segs">{seg(0, 'Hour', String(dispH).padStart(2, '0'))}<b>:</b>{seg(1, 'Minute', String(m).padStart(2, '0'))}{seconds && <><b>:</b><span className="v-time__seg">00</span></>}{hour12 && seg(2, 'AM or PM', h >= 12 ? 'PM' : 'AM')}</div>
        <button type="button" disabled={disabled} className="v-input__btn" style={{ marginRight: 8 }} aria-label="Pick time" onClick={() => setOpen((o) => !o)}><Icon name="chevDown" size={14} style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform var(--d3) var(--ease)' }} /></button>
        <i className="v-input__bar" />
      </div>
      <Floating anchor={wrap} open={open} onClose={() => setOpen(false)} className="v-menu-surface" role="dialog">
        <TimeColumns h={h} m={m} step={minuteStep} onPick={(nh, nm) => set(nh, nm)} />
      </Floating>
    </div>
  );
}
export function TimeColumns({ h, m, step, onPick }: { h: number; m: number; step: number; onPick: (h: number, m: number) => void }) {
  const hs = Array.from({ length: 24 }, (_, i) => i); const ms = Array.from({ length: Math.ceil(60 / step) }, (_, i) => i * step);
  const hr = useRef<HTMLDivElement>(null), mr = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { [hr.current, mr.current].forEach((c) => { const a = c?.querySelector<HTMLElement>('[data-on]'); if (c && a) c.scrollTop = a.offsetTop - c.clientHeight / 2 + a.clientHeight / 2; }); }, []);
  const col = (items: number[], cur: number, ref: React.RefObject<HTMLDivElement>, pick: (n: number) => void, label: string) => (
    <div ref={ref} className="v-timecol" role="listbox" aria-label={label}>{items.map((n) => <button key={n} type="button" role="option" aria-selected={n === cur} data-on={n === cur || undefined} onClick={() => pick(n)}>{String(n).padStart(2, '0')}</button>)}</div>
  );
  return <div className="v-timecols">{col(hs, h, hr, (n) => onPick(n, m), 'Hours')}{col(ms, m - (m % step), mr, (n) => onPick(h, n), 'Minutes')}</div>;
}

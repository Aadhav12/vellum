import { Fragment, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx, Floating, useControllable, type Size } from './utils';
import { Icon } from './Icon';
import { Checkbox } from './Choice';
import './select.css';

export interface Option { value: string; label: ReactNode; text?: string; hint?: ReactNode; disabled?: boolean; group?: string; icon?: string }
const txt = (o: Option) => (o.text ?? (typeof o.label === 'string' ? o.label : o.value)).toLowerCase();

/* ------------------------------------------------------------ list surface */
function Listbox({ id, options, selected, active, multiple, onPick, onHover, empty = 'No matches' }: { id: string; options: Option[]; selected: string[]; active: number; multiple?: boolean; onPick: (o: Option) => void; onHover: (i: number) => void; empty?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' }); }, [active]);
  if (!options.length) return <div className="v-list__empty">{empty}</div>;
  let lastGroup: string | undefined;
  return (
    <div ref={ref} className="v-list" role="listbox" id={id} aria-multiselectable={multiple || undefined}>
      {options.map((o, i) => {
        const head = o.group && o.group !== lastGroup; lastGroup = o.group;
        const sel = selected.includes(o.value);
        return (
          <Fragment key={o.value}>
            {head && <div className="v-list__group" role="presentation">{o.group}</div>}
            <div role="option" id={`${id}-${i}`} data-i={i} aria-selected={sel} aria-disabled={o.disabled || undefined} data-active={i === active || undefined} data-selected={sel || undefined} data-disabled={o.disabled || undefined}
              onMouseMove={() => i !== active && !o.disabled && onHover(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => !o.disabled && onPick(o)}>
              {multiple && <Checkbox size="sm" checked={sel} readOnly tabIndex={-1} onChange={() => {}} />}
              {o.icon && <Icon name={o.icon} className="v-list__ico" />}
              <span className="v-list__label">{o.label}</span>
              {o.hint && <span className="v-list__hint">{o.hint}</span>}
              {!multiple && <Icon name="check" size={14} className="v-list__check" />}
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}

function useNav(options: Option[], open: boolean, setOpen: (o: boolean) => void, pick: (o: Option) => void, selectedFirst: number) {
  const [active, setActive] = useState(-1);
  useEffect(() => { if (open) setActive(selectedFirst >= 0 ? selectedFirst : options.findIndex((o) => !o.disabled)); }, [open]); // eslint-disable-line
  const step = (d: 1 | -1) => setActive((cur) => { let i = cur; for (let n = 0; n < options.length; n++) { i = (i + d + options.length) % options.length; if (!options[i].disabled) return i; } return cur; });
  const type = useRef({ s: '', t: 0 });
  const onKey = (e: KeyboardEvent, allowType = true) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); open ? step(1) : setOpen(true); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); open ? step(-1) : setOpen(true); }
    else if (e.key === 'Home' && open) { e.preventDefault(); setActive(options.findIndex((o) => !o.disabled)); }
    else if (e.key === 'End' && open) { e.preventDefault(); setActive(options.length - 1 - [...options].reverse().findIndex((o) => !o.disabled)); }
    else if (e.key === 'Enter' || (e.key === ' ' && allowType && !type.current.s)) { if (open && active >= 0) { e.preventDefault(); pick(options[active]); } else if (!open) { e.preventDefault(); setOpen(true); } }
    else if (e.key === 'Tab') setOpen(false);
    else if (allowType && e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
      window.clearTimeout(type.current.t); type.current.s += e.key.toLowerCase(); type.current.t = window.setTimeout(() => (type.current.s = ''), 600);
      const i = options.findIndex((o) => !o.disabled && txt(o).startsWith(type.current.s)); if (i >= 0) { if (!open) setOpen(true); setActive(i); }
    }
  };
  return { active, setActive, onKey };
}

/* ------------------------------------------------------------------ Select */
export interface SelectProps { options: Option[]; value?: string | string[]; defaultValue?: string | string[]; onChange?: (v: any) => void; multiple?: boolean; placeholder?: string; size?: Size; status?: 'ok' | 'bad'; disabled?: boolean; id?: string; maxChips?: number; 'aria-label'?: string; width?: number | string }
export function Select({ options, value, defaultValue, onChange, multiple, placeholder = 'Select…', size = 'md', status, disabled, id, maxChips = 3, width, ...aria }: SelectProps) {
  const [val, setVal] = useControllable<string | string[]>(value, defaultValue ?? (multiple ? [] : ''), onChange);
  const sel = Array.isArray(val) ? val : val ? [val] : [];
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const uid = useId(); const lid = uid + 'l';
  const pick = (o: Option) => {
    if (multiple) setVal(sel.includes(o.value) ? sel.filter((v) => v !== o.value) : [...sel, o.value]);
    else { setVal(o.value); setOpen(false); }
  };
  const nav = useNav(options, open, setOpen, pick, options.findIndex((o) => sel.includes(o.value)));
  const chosen = options.filter((o) => sel.includes(o.value));
  return (
    <div className="v-select" style={{ width }}>
      <button ref={btn} id={id} type="button" role="combobox" aria-expanded={open} aria-controls={lid} aria-haspopup="listbox" aria-activedescendant={open && nav.active >= 0 ? `${lid}-${nav.active}` : undefined}
        disabled={disabled} className={cx('v-input v-select__btn', `v-input--${size}`)} data-open={open || undefined} data-status={status} data-disabled={disabled || undefined}
        onClick={() => setOpen((o) => !o)} onKeyDown={nav.onKey} {...aria}>
        <span className="v-select__val">
          {!chosen.length && <span className="v-select__ph">{placeholder}</span>}
          {!multiple && chosen[0] && <span className="v-select__single">{chosen[0].label}</span>}
          {multiple && chosen.slice(0, maxChips).map((o) => (
            <span key={o.value} className="v-tagpill">{o.label}<span role="button" aria-label={`Remove ${o.value}`} onClick={(e) => { e.stopPropagation(); pick(o); }}><Icon name="x" size={10} /></span></span>
          ))}
          {multiple && chosen.length > maxChips && <span className="v-select__more">+{chosen.length - maxChips}</span>}
        </span>
        <Icon name="chevDown" className="v-select__chev" />
        <i className="v-input__bar" />
      </button>
      <Floating anchor={btn} open={open} onClose={() => setOpen(false)} matchWidth className="v-menu-surface" role="presentation">
        <Listbox id={lid} options={options} selected={sel} active={nav.active} multiple={multiple} onPick={pick} onHover={nav.setActive} />
      </Floating>
    </div>
  );
}

/* ---------------------------------------------------------------- Combobox */
export function Combobox({ options, value, defaultValue = '', onChange, placeholder = 'Search…', size = 'md', status, disabled, width, emptyText, id }: { options: Option[]; value?: string; defaultValue?: string; onChange?: (v: string) => void; placeholder?: string; size?: Size; status?: 'ok' | 'bad'; disabled?: boolean; width?: number | string; emptyText?: ReactNode; id?: string }) {
  const [val, setVal] = useControllable(value, defaultValue, onChange);
  const cur = options.find((o) => o.value === val);
  const label = cur ? (typeof cur.label === 'string' ? cur.label : cur.text ?? cur.value) : '';
  const [q, setQ] = useState(label);
  const [open, setOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { if (!open) { setQ(label); setDirty(false); } }, [label, open]);
  const list = useMemo(() => (dirty && q ? options.filter((o) => txt(o).includes(q.toLowerCase())) : options), [options, q, dirty]);
  const wrap = useRef<HTMLDivElement>(null);
  const uid = useId(); const lid = uid + 'l';
  const pick = (o: Option) => { setVal(o.value); setQ(typeof o.label === 'string' ? o.label : o.text ?? o.value); setDirty(false); setOpen(false); };
  const nav = useNav(list, open, setOpen, pick, list.findIndex((o) => o.value === val));
  useEffect(() => { if (open && dirty) nav.setActive(list.findIndex((o) => !o.disabled)); }, [q]); // eslint-disable-line
  return (
    <div className="v-select" style={{ width }}>
      <div ref={wrap} className={cx('v-input', `v-input--${size}`)} data-status={status} data-disabled={disabled || undefined} data-open={open || undefined}>
        <span className="v-input__ico v-input__adorn"><Icon name="search" /></span>
        <input id={id} role="combobox" aria-expanded={open} aria-controls={lid} aria-autocomplete="list" aria-activedescendant={open && nav.active >= 0 ? `${lid}-${nav.active}` : undefined}
          className="v-input__el" disabled={disabled} placeholder={placeholder} value={q} autoComplete="off"
          onFocus={(e) => { setOpen(true); e.target.select(); }} onClick={() => setOpen(true)}
          onChange={(e) => { setQ(e.target.value); setDirty(true); setOpen(true); }} onKeyDown={(e) => nav.onKey(e, false)} />
        {val && <button type="button" tabIndex={-1} aria-label="Clear" className="v-input__clear" data-show onMouseDown={(e) => e.preventDefault()} onClick={() => { setVal(''); setQ(''); }}><Icon name="x" size={12} /></button>}
        <span className="v-input__adorn"><Icon name="chevDown" className="v-select__chev" data-open={open || undefined} /></span>
        <i className="v-input__bar" />
      </div>
      <Floating anchor={wrap} open={open} onClose={() => setOpen(false)} matchWidth className="v-menu-surface" role="presentation">
        <Listbox id={lid} options={list} selected={val ? [val] : []} active={nav.active} onPick={pick} onHover={nav.setActive} empty={emptyText} />
      </Floating>
    </div>
  );
}

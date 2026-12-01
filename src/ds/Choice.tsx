import { createContext, forwardRef, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx, toneAttr, useControllable, type Size, type Tone } from './utils';
import './choice.css';

/* ---------------------------------------------------------------- Checkbox */
export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> { label?: ReactNode; description?: ReactNode; indeterminate?: boolean; tone?: Tone; size?: Size }
/** The tick is a stroked path whose dash offset animates — it draws itself. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox({ label, description, indeterminate, tone, size = 'md', className, ...rest }, ref) {
  const el = useRef<HTMLInputElement>(null);
  useEffect(() => { if (el.current) el.current.indeterminate = !!indeterminate; }, [indeterminate]);
  return (
    <label className={cx('v-check', `v-check--${size}`, className)} data-tone={toneAttr(tone)}>
      <input ref={(n) => { (el as React.MutableRefObject<HTMLInputElement | null>).current = n; if (typeof ref === 'function') ref(n); else if (ref) ref.current = n; }} type="checkbox" {...rest} />
      <span className="v-check__box" aria-hidden>
        <svg viewBox="0 0 16 16"><path className="v-check__tick" d="M3.5 8.5l3 3 6-7" pathLength={1} /><path className="v-check__dash" d="M4 8h8" pathLength={1} /></svg>
      </span>
      {(label || description) && <span className="v-check__text">{label && <span>{label}</span>}{description && <em>{description}</em>}</span>}
    </label>
  );
});

/* ------------------------------------------------------------------- Radio */
interface RGCtx { name: string; value?: string; set: (v: string) => void; tone?: Tone; disabled?: boolean }
const RG = createContext<RGCtx | null>(null);
export function RadioGroup({ value, defaultValue, onChange, name, children, tone, disabled, direction = 'column', label, className }: { value?: string; defaultValue?: string; onChange?: (v: string) => void; name?: string; children: ReactNode; tone?: Tone; disabled?: boolean; direction?: 'row' | 'column'; label?: string; className?: string }) {
  const id = useId();
  const [v, set] = useControllable(value, defaultValue ?? '', onChange);
  return <RG.Provider value={{ name: name ?? id, value: v, set, tone, disabled }}><div role="radiogroup" aria-label={label} className={cx('v-group', `v-group--${direction}`, className)}>{children}</div></RG.Provider>;
}
export function Radio({ value, label, description, disabled, tone }: { value: string; label?: ReactNode; description?: ReactNode; disabled?: boolean; tone?: Tone }) {
  const g = useContext(RG)!;
  return (
    <label className="v-check v-radio" data-tone={toneAttr(tone ?? g.tone)}>
      <input type="radio" name={g.name} value={value} checked={g.value === value} disabled={disabled || g.disabled} onChange={() => g.set(value)} />
      <span className="v-check__box v-radio__box" aria-hidden><i /></span>
      {(label || description) && <span className="v-check__text">{label && <span>{label}</span>}{description && <em>{description}</em>}</span>}
    </label>
  );
}

/* ------------------------------------------------------------------ Switch */
export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> { label?: ReactNode; description?: ReactNode; tone?: Tone; size?: Size; labelLeft?: boolean }
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch({ label, description, tone, size = 'md', labelLeft, className, ...rest }, ref) {
  return (
    <label className={cx('v-switch', `v-switch--${size}`, labelLeft && 'v-switch--left', className)} data-tone={toneAttr(tone)}>
      <input ref={ref} type="checkbox" role="switch" {...rest} />
      <span className="v-switch__track" aria-hidden><i /></span>
      {(label || description) && <span className="v-check__text">{label && <span>{label}</span>}{description && <em>{description}</em>}</span>}
    </label>
  );
});

/* ------------------------------------------------------------------ Choice */
/** Exercise-style answer row: 1-px frame, number key, and an inset bar that grows in. */
export interface ChoiceProps { children: ReactNode; keyHint?: string; state?: 'ok' | 'bad' | 'sel' | 'dim'; onClick?: () => void; disabled?: boolean; className?: string }
export function Choice({ children, keyHint, state, onClick, disabled, className }: ChoiceProps) {
  return (
    <button type="button" className={cx('v-choice', className)} data-state={state} onClick={onClick} disabled={disabled}>
      {keyHint && <span className="v-choice__k">{keyHint}</span>}<span className="v-choice__t">{children}</span>
      {state === 'ok' && <span className="v-choice__m">✓</span>}{state === 'bad' && <span className="v-choice__m">✗</span>}
    </button>
  );
}
export function ChoiceList({ children, className }: { children: ReactNode; className?: string }) { return <div role="group" className={cx('v-choices', className)}>{children}</div>; }

/* --------------------------------------------------------------- Segmented */
export interface SegmentedProps<T extends string> { options: Array<{ value: T; label: ReactNode; disabled?: boolean; tone?: Tone }>; value?: T; defaultValue?: T; onChange?: (v: T) => void; size?: Size; block?: boolean; tone?: Tone; 'aria-label'?: string }
/** A single sliding indicator moves between options (measured, not guessed). */
export function Segmented<T extends string>({ options, value, defaultValue, onChange, size = 'md', block, tone, ...rest }: SegmentedProps<T>) {
  const [v, set] = useControllable<T>(value, defaultValue ?? options[0].value, onChange);
  const wrap = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<{ x: number; w: number } | null>(null);
  const measure = () => { const b = wrap.current?.querySelector<HTMLElement>(`[data-v="${CSS.escape(v)}"]`); if (b) setRect({ x: b.offsetLeft, w: b.offsetWidth }); };
  useLayoutEffect(measure, [v, options.length]); // eslint-disable-line
  useEffect(() => { const ro = new ResizeObserver(measure); if (wrap.current) ro.observe(wrap.current); document.fonts?.ready.then(measure); return () => ro.disconnect(); }, []); // eslint-disable-line
  const cur = options.find((o) => o.value === v);
  return (
    <div ref={wrap} role="radiogroup" className={cx('v-seg', `v-seg--${size}`, block && 'v-seg--block')} data-tone={toneAttr(cur?.tone ?? tone)} data-ready={rect ? '' : undefined} {...rest}>
      {rect && <i className="v-seg__ind" style={{ transform: `translateX(${rect.x}px)`, width: rect.w }} />}
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === v} data-v={o.value} disabled={o.disabled} data-tone={toneAttr(o.tone)}
          onClick={() => set(o.value)} onKeyDown={(e) => {
            const i = options.findIndex((x) => x.value === v); const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!dir) return;
            e.preventDefault(); const n = options[(i + dir + options.length) % options.length]; set(n.value); (wrap.current?.querySelector(`[data-v="${CSS.escape(n.value)}"]`) as HTMLElement)?.focus();
          }}>{o.label}</button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------- ToggleButton */
export function ToggleButton({ pressed, defaultPressed = false, onChange, children, tone }: { pressed?: boolean; defaultPressed?: boolean; onChange?: (p: boolean) => void; children: ReactNode; tone?: Tone }) {
  const [p, set] = useControllable(pressed, defaultPressed, onChange);
  return <button type="button" aria-pressed={p} data-tone={toneAttr(tone)} className="v-toggle" onClick={() => set(!p)}>{children}</button>;
}

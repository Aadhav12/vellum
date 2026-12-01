import { forwardRef, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ChangeEvent, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { cx, useControllable, type Size } from './utils';
import { Icon, type IconName } from './Icon';
import { Spinner } from './Feedback';
import { Kbd } from './Badge';
import './input.css';

/* ------------------------------------------------------------------ Field */
export interface FieldProps { label?: ReactNode; hint?: ReactNode; error?: ReactNode; optional?: boolean; required?: boolean; htmlFor?: string; counter?: ReactNode; children: ReactNode; className?: string; inline?: boolean }
/** Label + control + hint/error. The error row collapses open with a height transition. */
export function Field({ label, hint, error, optional, required, htmlFor, counter, children, className, inline }: FieldProps) {
  return (
    <div className={cx('v-field', inline && 'v-field--inline', className)} data-invalid={!!error || undefined}>
      {(label || counter) && (
        <div className="v-field__head">
          {label && <label htmlFor={htmlFor} className="v-field__label">{label}{required && <i className="v-field__req" aria-hidden>*</i>}{optional && <span className="v-field__opt">optional</span>}</label>}
          {counter && <span className="v-field__count">{counter}</span>}
        </div>
      )}
      {children}
      <div className="v-collapse" data-open={!!(error || hint) || undefined}><div><p className={cx('v-field__note', error && 'is-error')} id={htmlFor ? htmlFor + '-note' : undefined}>{error ?? hint}</p></div></div>
    </div>
  );
}

/* ------------------------------------------------------------------ Input */
export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix'> {
  size?: Size; status?: 'ok' | 'bad'; leading?: IconName | ReactNode; trailing?: ReactNode; prefix?: ReactNode; suffix?: ReactNode;
  loading?: boolean; clearable?: boolean; onClear?: () => void; answer?: boolean; wrapClassName?: string;
}
const isIcon = (v: unknown): v is IconName => typeof v === 'string';

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { size = 'md', status, leading, trailing, prefix, suffix, loading, clearable, onClear, answer, className, wrapClassName, disabled, readOnly, value, defaultValue, onChange, ...rest }, ref) {
  const inner = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inner.current!);
  const [has, setHas] = useState(!!(value ?? defaultValue));
  useEffect(() => { if (value !== undefined) setHas(String(value).length > 0); }, [value]);
  return (
    <div className={cx('v-input', `v-input--${size}`, answer && 'v-input--answer', wrapClassName)} data-status={status} data-disabled={disabled || undefined} data-readonly={readOnly || undefined}
      onMouseDown={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); inner.current?.focus(); } }}>
      {leading && <span className="v-input__adorn v-input__ico">{isIcon(leading) ? <Icon name={leading} /> : leading}</span>}
      {prefix && <span className="v-input__affix">{prefix}</span>}
      <input ref={inner} className={cx('v-input__el', className)} disabled={disabled} readOnly={readOnly} value={value} defaultValue={defaultValue}
        onChange={(e) => { setHas(e.target.value.length > 0); onChange?.(e); }} {...rest} />
      {suffix && <span className="v-input__affix v-input__affix--r">{suffix}</span>}
      {loading && <span className="v-input__adorn"><Spinner size={13} /></span>}
      {clearable && (
        <button type="button" tabIndex={-1} aria-label="Clear" className="v-input__clear" data-show={(has && !disabled && !readOnly) || undefined}
          onMouseDown={(e) => e.preventDefault()} onClick={() => { onClear?.(); inner.current?.focus(); }}><Icon name="x" size={12} /></button>
      )}
      {!loading && status && <span className="v-input__adorn v-input__status"><Icon name={status === 'ok' ? 'check' : 'alert'} size={14} /></span>}
      {trailing && <span className="v-input__adorn">{trailing}</span>}
      <i className="v-input__bar" />
    </div>
  );
});

/* --------------------------------------------------------------- Textarea */
export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> { status?: 'ok' | 'bad'; autosize?: boolean; maxRows?: number; answer?: boolean }
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ status, autosize, maxRows = 10, answer, className, disabled, onChange, rows = 3, ...rest }, ref) {
  const el = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => el.current!);
  const fit = () => {
    const t = el.current; if (!t || !autosize) return;
    t.style.height = 'auto';
    const lh = parseFloat(getComputedStyle(t).lineHeight) || 20;
    t.style.height = Math.min(t.scrollHeight + 2, lh * maxRows + 24) + 'px';
  };
  useLayoutEffect(fit, [rest.value]); // eslint-disable-line
  return (
    <div className={cx('v-input v-input--area', answer && 'v-input--answer')} data-status={status} data-disabled={disabled || undefined}>
      <textarea ref={el} rows={rows} className={cx('v-input__el', className)} disabled={disabled} onChange={(e) => { fit(); onChange?.(e); }} {...rest} />
      <i className="v-input__bar" />
    </div>
  );
});

/* ------------------------------------------------------------ NumberInput */
export interface NumberInputProps { value?: number; defaultValue?: number; onChange?: (v: number) => void; min?: number; max?: number; step?: number; size?: Size; disabled?: boolean; suffix?: ReactNode; id?: string; 'aria-label'?: string; width?: number | string }
export function NumberInput({ value, defaultValue = 0, onChange, min = -Infinity, max = Infinity, step = 1, size = 'md', disabled, suffix, width, ...rest }: NumberInputProps) {
  const [v, setV] = useControllable(value, defaultValue, onChange);
  const [text, setText] = useState(String(v));
  const [bump, setBump] = useState(0);
  const ref = useRef(v); ref.current = v;
  const timer = useRef<number>();
  useEffect(() => setText(String(v)), [v]);
  const clamp = (n: number) => Math.min(max, Math.max(min, +n.toFixed(6)));
  const nudge = (d: number) => { const n = clamp(ref.current + d * step); ref.current = n; setV(n); setBump((b) => b + 1); };
  const hold = (d: number) => {
    nudge(d);
    let delay = 380;
    const loop = () => { timer.current = window.setTimeout(() => { nudge(d); delay = Math.max(40, delay * 0.82); loop(); }, delay); };
    loop();
  };
  const stop = () => window.clearTimeout(timer.current);
  useEffect(() => stop, []);
  return (
    <div className={cx('v-input v-input--num', `v-input--${size}`)} data-disabled={disabled || undefined} style={{ width }}>
      <button type="button" tabIndex={-1} className="v-num-btn" aria-label="Decrease" disabled={disabled || v <= min} onPointerDown={() => hold(-1)} onPointerUp={stop} onPointerLeave={stop}><Icon name="minus" size={12} /></button>
      <input className="v-input__el" inputMode="decimal" disabled={disabled} value={text} aria-valuenow={v} role="spinbutton"
        onChange={(e) => setText(e.target.value)}
        onBlur={() => { const n = parseFloat(text.replace(',', '.')); const c = clamp(isNaN(n) ? v : n); setV(c); setText(String(c)); }}
        onKeyDown={(e) => { if (e.key === 'ArrowUp') { e.preventDefault(); nudge(e.shiftKey ? 10 : 1); } if (e.key === 'ArrowDown') { e.preventDefault(); nudge(e.shiftKey ? -10 : -1); } if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} {...rest} />
      <span key={bump} className="v-num-pulse" />
      {suffix && <span className="v-input__affix v-input__affix--r">{suffix}</span>}
      <button type="button" tabIndex={-1} className="v-num-btn" aria-label="Increase" disabled={disabled || v >= max} onPointerDown={() => hold(1)} onPointerUp={stop} onPointerLeave={stop}><Icon name="plus" size={12} /></button>
      <i className="v-input__bar" />
    </div>
  );
}

/* ---------------------------------------------------------- PasswordInput */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, 'type' | 'trailing'> & { meter?: boolean }>(function PasswordInput({ meter, onChange, ...rest }, ref) {
  const [show, setShow] = useState(false);
  const [score, setScore] = useState(0);
  const calc = (s: string) => Math.min(4, (s.length >= 8 ? 1 : 0) + (/[A-Z]/.test(s) && /[a-z]/.test(s) ? 1 : 0) + (/\d/.test(s) ? 1 : 0) + (/[^A-Za-z0-9]/.test(s) ? 1 : 0));
  return (
    <div>
      <Input ref={ref} type={show ? 'text' : 'password'} leading="lock" onChange={(e) => { setScore(calc(e.target.value)); onChange?.(e); }}
        trailing={<button type="button" className="v-input__btn" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow((s) => !s)}><Icon name={show ? 'eyeOff' : 'eye'} /></button>} {...rest} />
      {meter && <div className="v-pwmeter" data-score={score}>{[0, 1, 2, 3].map((i) => <i key={i} data-on={i < score || undefined} />)}<span>{['', 'weak', 'fair', 'good', 'strong'][score]}</span></div>}
    </div>
  );
});

/* ------------------------------------------------------------ SearchInput */
export const SearchInput = forwardRef<HTMLInputElement, Omit<InputProps, 'leading' | 'type'> & { shortcut?: string }>(function SearchInput({ shortcut = '/', value, defaultValue, onChange, ...rest }, ref) {
  const [v, setV] = useControllable(value as string | undefined, (defaultValue as string) ?? '');
  const local = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => local.current!);
  useEffect(() => {
    if (!shortcut) return;
    const h = (e: KeyboardEvent) => { if (e.key === shortcut && !/input|textarea|select/i.test((e.target as HTMLElement).tagName)) { e.preventDefault(); local.current?.focus(); } };
    document.addEventListener('keydown', h); return () => document.removeEventListener('keydown', h);
  }, [shortcut]);
  return <Input ref={local} type="search" leading="search" placeholder="Search…" value={v} clearable onClear={() => setV('')}
    onChange={(e: ChangeEvent<HTMLInputElement>) => { setV(e.target.value); onChange?.(e); }} trailing={shortcut && !v ? <Kbd>{shortcut}</Kbd> : undefined} {...rest} />;
});

/* --------------------------------------------------------------- OTPInput */
export function OTPInput({ length = 6, value, onChange, onComplete, status }: { length?: number; value?: string; onChange?: (v: string) => void; onComplete?: (v: string) => void; status?: 'ok' | 'bad' }) {
  const [v, setV] = useControllable(value, '', onChange);
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const set = (next: string) => { next = next.replace(/\D/g, '').slice(0, length); setV(next); if (next.length === length) onComplete?.(next); };
  return (
    <div className="v-otp" role="group" aria-label="One-time code" data-status={status}>
      {Array.from({ length }, (_, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} inputMode="numeric" autoComplete="one-time-code" maxLength={1} value={v[i] ?? ''} aria-label={`Digit ${i + 1}`}
          data-filled={v[i] ? '' : undefined}
          onChange={(e) => { const d = e.target.value.replace(/\D/g, ''); if (!d) return; set(v.slice(0, i) + d[d.length - 1] + v.slice(i + 1)); refs.current[Math.min(i + 1, length - 1)]?.focus(); }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace') { e.preventDefault(); if (v[i]) set(v.slice(0, i) + v.slice(i + 1)); else { set(v.slice(0, i - 1) + v.slice(i)); refs.current[Math.max(0, i - 1)]?.focus(); } }
            if (e.key === 'ArrowLeft') refs.current[Math.max(0, i - 1)]?.focus();
            if (e.key === 'ArrowRight') refs.current[Math.min(length - 1, i + 1)]?.focus();
          }}
          onPaste={(e) => { e.preventDefault(); set(e.clipboardData.getData('text')); refs.current[Math.min(length - 1, e.clipboardData.getData('text').replace(/\D/g, '').length)]?.focus(); }}
          onFocus={(e) => e.target.select()} />
      ))}
    </div>
  );
}

/* --------------------------------------------------------------- TagInput */
export function TagInput({ value, defaultValue = [], onChange, placeholder = 'Add…', max, validate }: { value?: string[]; defaultValue?: string[]; onChange?: (v: string[]) => void; placeholder?: string; max?: number; validate?: (s: string) => boolean }) {
  const [tags, setTags] = useControllable(value, defaultValue, onChange);
  const [text, setText] = useState('');
  const [shake, setShake] = useState(0);
  const add = (raw: string) => {
    const s = raw.trim(); if (!s) return;
    if (tags.includes(s) || (validate && !validate(s)) || (max && tags.length >= max)) { setShake((n) => n + 1); return; }
    setTags([...tags, s]); setText('');
  };
  const id = useId();
  return (
    <div className="v-input v-input--tags" key={shake} data-shake={shake ? '' : undefined} onMouseDown={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); document.getElementById(id)?.focus(); } }}>
      {tags.map((t) => (
        <span key={t} className="v-tagpill">{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => setTags(tags.filter((x) => x !== t))}><Icon name="x" size={10} /></button></span>
      ))}
      <input id={id} className="v-input__el" value={text} placeholder={tags.length ? '' : placeholder} onChange={(e) => { const v = e.target.value; if (v.endsWith(',')) add(v.slice(0, -1)); else setText(v); }}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(text); } if (e.key === 'Backspace' && !text && tags.length) setTags(tags.slice(0, -1)); }} onBlur={() => add(text)} />
      <i className="v-input__bar" />
    </div>
  );
}

/* ------------------------------------------------------------- UmlautBar */
/** The ä ö ü ß helper row — inserts at the caret of the target input. */
export function UmlautBar({ target, chars = ['ä', 'ö', 'ü', 'ß'], hint = 'or ae oe ue ss' }: { target: React.RefObject<HTMLInputElement>; chars?: string[]; hint?: string }) {
  const put = (c: string) => {
    const el = target.current; if (!el) return;
    const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? s;
    const next = el.value.slice(0, s) + c + el.value.slice(e);
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    setter.call(el, next); el.dispatchEvent(new Event('input', { bubbles: true }));
    el.focus(); el.setSelectionRange(s + c.length, s + c.length);
  };
  return (
    <div className="v-umlauts">
      {chars.map((c) => <button key={c} type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => put(c)}>{c}</button>)}
      {hint && <span>{hint}</span>}
    </div>
  );
}

/* --------------------------------------------------------------- Dropzone */
export function Dropzone({ onFiles, accept, multiple = true, hint = 'or click to browse' }: { onFiles?: (f: File[]) => void; accept?: string; multiple?: boolean; hint?: string }) {
  const [over, setOver] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const take = (list: FileList | null) => { if (!list?.length) return; const f = [...list]; setFiles(multiple ? (p) => [...p, ...f] : f); onFiles?.(f); };
  return (
    <div>
      <div className="v-drop" data-over={over || undefined} role="button" tabIndex={0}
        onClick={() => input.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), input.current?.click())}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}>
        <span className="v-drop__ico"><Icon name="upload" size={20} /></span>
        <b>Drop files here</b><span>{hint}</span>
        <input ref={input} type="file" hidden accept={accept} multiple={multiple} onChange={(e) => take(e.target.files)} />
      </div>
      {files.length > 0 && (
        <ul className="v-files">
          {files.map((f, i) => (
            <li key={f.name + i}><Icon name="file" /><span>{f.name}</span><em>{(f.size / 1024).toFixed(1)} kB</em><button type="button" aria-label="Remove" onClick={() => setFiles(files.filter((_, j) => j !== i))}><Icon name="x" size={12} /></button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

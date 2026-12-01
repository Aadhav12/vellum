import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cx, toneAttr, type Tone } from './utils';
import { Icon } from './Icon';
import './feedback.css';

/** Square spinner: two squares chase each other around a frame. */
export function Spinner({ size = 16, className, tone }: { size?: number; className?: string; tone?: Tone }) {
  return <span role="status" aria-label="Loading" data-tone={toneAttr(tone)} className={cx('v-spin', className)} style={{ width: size, height: size }}><i /><i /></span>;
}

export interface ProgressProps { value?: number; max?: number; tone?: Tone; size?: 'xs' | 'sm' | 'md' | 'lg'; striped?: boolean; indeterminate?: boolean; label?: ReactNode; showValue?: boolean; className?: string }
export function Progress({ value = 0, max = 100, tone = 'accent', size = 'md', striped, indeterminate, label, showValue, className }: ProgressProps) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={cx('v-progress', className)}>
      {(label || showValue) && <div className="v-progress__head"><span>{label}</span>{showValue && <span className="v-progress__val">{Math.round(pct)}%</span>}</div>}
      <div role="progressbar" aria-valuenow={indeterminate ? undefined : value} aria-valuemin={0} aria-valuemax={max}
        data-tone={toneAttr(tone === 'neutral' ? undefined : tone)} className={cx('v-bar', `v-bar--${size}`, tone === 'neutral' && 'v-bar--ink', striped && 'v-bar--striped', indeterminate && 'v-bar--indet')}>
        <i style={{ width: indeterminate ? undefined : pct + '%' }} />
      </div>
    </div>
  );
}

export type TickState = 'ok' | 'bad' | 'cur' | undefined;
export function Ticks({ items, className }: { items: TickState[]; className?: string }) {
  return <div className={cx('v-ticks', className)} role="img" aria-label={`${items.filter((i) => i === 'ok').length} correct of ${items.length}`}>{items.map((s, i) => <i key={i} data-s={s} style={{ transitionDelay: `${Math.min(i * 12, 300)}ms` }} />)}</div>;
}

export interface MasteryProps { parts: { new?: number; learning?: number; familiar?: number; solid?: number; mastered?: number }; legend?: boolean; className?: string }
const MASTERY: Array<[keyof MasteryProps['parts'], string]> = [['mastered', 'mastered'], ['solid', 'solid'], ['familiar', 'familiar'], ['learning', 'learning'], ['new', 'new']];
export function MasteryBar({ parts, legend, className }: MasteryProps) {
  const total = Object.values(parts).reduce((a, b) => a + (b ?? 0), 0) || 1;
  return (
    <div className={className}>
      <div className="v-mbar">{MASTERY.map(([k]) => <i key={k} data-m={k} title={`${k}: ${parts[k] ?? 0}`} style={{ width: ((parts[k] ?? 0) / total) * 100 + '%' }} />)}</div>
      {legend && <div className="v-mlegend">{MASTERY.map(([k, l]) => <span key={k} data-m={k}>{l}</span>)}</div>}
    </div>
  );
}

export function Skeleton({ width, height = 14, className, style }: { width?: number | string; height?: number | string; className?: string; style?: CSSProperties }) {
  return <span aria-hidden="true" className={cx('v-skel', className)} style={{ width, height, ...style }} />;
}

export interface AlertProps { tone?: Tone | 'info'; title?: ReactNode; children?: ReactNode; onClose?: () => void; icon?: boolean; action?: ReactNode; className?: string }
const ALERT_ICON: Record<string, string> = { green: 'check', red: 'x', warn: 'alert' };
/** Left-ruled callout. */
export function Alert({ tone = 'accent', title, children, onClose, icon = true, action, className }: AlertProps) {
  const t = tone === 'info' ? 'accent' : tone;
  return (
    <div role="alert" data-tone={toneAttr(t)} className={cx('v-alert', className)}>
      {icon && <span className="v-alert__ico"><Icon name={ALERT_ICON[t] ?? 'info'} size={14} /></span>}
      <div className="v-alert__body">{title && <b>{title}</b>}{children && <div>{children}</div>}{action && <div className="v-alert__act">{action}</div>}</div>
      {onClose && <button type="button" className="v-alert__x" onClick={onClose} aria-label="Dismiss"><Icon name="x" size={12} /></button>}
    </div>
  );
}

/** Answer-feedback strip: green ✓ / red ✗, with the continue hint at the right. */
export function FeedbackBar({ ok, children, hint = '⏎ continue' }: { ok: boolean; children: ReactNode; hint?: ReactNode }) {
  return <div role="status" className={cx('v-fb', ok ? 'v-fb--ok' : 'v-fb--bad')} data-tone={ok ? 'green' : 'red'}><span><span className="v-fb__mark">{ok ? '✓' : '✗'}</span> {children}</span>{hint && <span className="v-fb__go">{hint}</span>}</div>;
}

/** Count up/down to a number with easing. */
export function AnimatedNumber({ value, duration = 900, format = (n: number) => Math.round(n).toLocaleString('en-US') }: { value: number; duration?: number; format?: (n: number) => string }) {
  const [v, setV] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now(), a = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const e = 1 - Math.pow(1 - p, 4);
      setV(a + (value - a) * e);
      if (p < 1) raf = requestAnimationFrame(tick); else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <span className="v-num">{format(v)}</span>;
}

export function Stat({ label, value, delta, hint, tone }: { label: ReactNode; value: ReactNode; delta?: { v: string; up?: boolean }; hint?: ReactNode; tone?: Tone }) {
  return (
    <div className="v-stat" data-tone={toneAttr(tone)}>
      <div className="v-label">{label}</div>
      <div className="v-stat__v">{value}{delta && <span className={cx('v-stat__d', delta.up ? 'is-up' : 'is-down')}><Icon name={delta.up ? 'arrowUp' : 'arrowDown'} size={11} />{delta.v}</span>}</div>
      {hint && <div className="v-stat__h">{hint}</div>}
    </div>
  );
}

import { useRef, useState, type ReactNode } from 'react';
import { cx, toneAttr, useControllable, type Tone } from './utils';
import './slider.css';

export interface SliderProps {
  value?: number | [number, number]; defaultValue?: number | [number, number]; onChange?: (v: any) => void;
  min?: number; max?: number; step?: number; marks?: Array<number | { value: number; label?: ReactNode }>; tone?: Tone;
  disabled?: boolean; format?: (n: number) => string; showValue?: boolean; 'aria-label'?: string;
}
/**
 * Square thumbs, pointer-captured drag, keyboard (←→ ↑↓ Home End PgUp PgDn),
 * a value bubble that appears on hover/drag, and thumb size springs on grab.
 */
export function Slider({ value, defaultValue, onChange, min = 0, max = 100, step = 1, marks, tone, disabled, format = (n) => String(n), showValue = true, ...aria }: SliderProps) {
  const range = Array.isArray(value ?? defaultValue);
  const [v, setV] = useControllable<number | [number, number]>(value, defaultValue ?? (range ? [min, max] : min), onChange);
  const vals = (Array.isArray(v) ? v : [v]) as number[];
  const track = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const pct = (n: number) => ((n - min) / (max - min)) * 100;
  const snap = (n: number) => Math.min(max, Math.max(min, Math.round((n - min) / step) * step + min));
  const emit = (i: number, n: number) => {
    n = +snap(n).toFixed(6);
    if (!Array.isArray(v)) return setV(n);
    const next: [number, number] = [...v] as [number, number]; next[i] = n;
    if (i === 0) next[0] = Math.min(n, next[1]); else next[1] = Math.max(n, next[0]);
    setV(next);
  };
  const fromPointer = (x: number) => { const r = track.current!.getBoundingClientRect(); return min + Math.min(1, Math.max(0, (x - r.left) / r.width)) * (max - min); };
  const start = (e: React.PointerEvent, forced?: number) => {
    if (disabled) return;
    const n = fromPointer(e.clientX);
    const i = forced ?? (vals.length === 1 ? 0 : Math.abs(n - vals[0]) <= Math.abs(n - vals[1]) ? 0 : 1);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag(i); emit(i, n);
    (track.current!.querySelectorAll<HTMLElement>('[role=slider]')[i])?.focus();
  };
  const markList = (marks ?? []).map((m) => (typeof m === 'number' ? { value: m } : m));
  const lo = vals.length === 2 ? pct(vals[0]) : 0, hi = pct(vals[vals.length - 1]);
  return (
    <div className={cx('v-slider', disabled && 'is-disabled')} data-tone={toneAttr(tone)} data-drag={drag !== null || undefined}>
      <div ref={track} className="v-slider__track" onPointerDown={(e) => { if ((e.target as HTMLElement).getAttribute('role') !== 'slider') start(e); }}
        onPointerMove={(e) => drag !== null && emit(drag, fromPointer(e.clientX))} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
        <div className="v-slider__rail"><i style={{ left: lo + '%', width: hi - lo + '%' }} /></div>
        {markList.map((m, i) => <span key={i} className="v-slider__mark" data-in={pct(m.value) >= lo && pct(m.value) <= hi || undefined} style={{ left: pct(m.value) + '%' }}>{'label' in m && m.label != null && <em>{m.label}</em>}</span>)}
        {vals.map((n, i) => (
          <div key={i} role="slider" tabIndex={disabled ? -1 : 0} aria-valuemin={min} aria-valuemax={max} aria-valuenow={n} aria-disabled={disabled} aria-orientation="horizontal" {...aria}
            className="v-slider__thumb" data-active={drag === i || undefined} style={{ left: pct(n) + '%' }}
            onPointerDown={(e) => { e.stopPropagation(); start(e, i); }}
            onKeyDown={(e) => {
              const k = e.key; const big = step * Math.max(1, Math.round((max - min) / step / 10));
              const d = k === 'ArrowRight' || k === 'ArrowUp' ? step : k === 'ArrowLeft' || k === 'ArrowDown' ? -step : k === 'PageUp' ? big : k === 'PageDown' ? -big : 0;
              if (d) { e.preventDefault(); emit(i, n + d); } else if (k === 'Home') { e.preventDefault(); emit(i, min); } else if (k === 'End') { e.preventDefault(); emit(i, max); }
            }}>
            {showValue && <span className="v-slider__tip">{format(n)}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

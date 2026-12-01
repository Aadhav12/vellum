import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';

export type Tone = 'accent' | 'neutral' | 'green' | 'red' | 'warn' | 'rose' | 'clay' | 'amber' | 'olive' | 'jade' | 'teal' | 'cyan' | 'azure' | 'blue' | 'violet' | 'plum' | 'orange' | 'yellow' | 'lime' | 'sky' | 'indigo' | 'magenta' | 'slate';
export type Size = 'sm' | 'md' | 'lg';

export const cx = (...a: unknown[]) => a.filter(Boolean).join(' ');
export const toneAttr = (t?: Tone) => (t && t !== 'neutral' ? t : undefined);

/** Controlled / uncontrolled state in one hook. */
export function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (v: T) => void) {
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? (value as T) : inner;
  const set = useCallback((v: T) => { if (!controlled) setInner(v); onChange?.(v); }, [controlled, onChange]);
  return [current, set] as const;
}

/** Keeps a node mounted long enough to play its exit animation. */
export function usePresence(open: boolean, ms = 200) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (open) {
      setMounted(true);
      let b = 0;
      const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setShown(true)); });
      return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
    }
    setShown(false);
    const t = setTimeout(() => setMounted(false), ms);
    return () => clearTimeout(t);
  }, [open, ms]);
  return { mounted, state: (shown ? 'open' : 'closed') as 'open' | 'closed' };
}

export function useOutside(refs: Array<RefObject<HTMLElement>>, active: boolean, onOutside: () => void) {
  const cb = useRef(onOutside); cb.current = onOutside;
  useEffect(() => {
    if (!active) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (refs.some((r) => r.current?.contains(t))) return;
      cb.current();
    };
    document.addEventListener('pointerdown', down);
    return () => document.removeEventListener('pointerdown', down);
  }, [active, refs]);
}

export function useEscape(active: boolean, fn: () => void) {
  const cb = useRef(fn); cb.current = fn;
  useEffect(() => {
    if (!active) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); cb.current(); } };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [active]);
}

export function useLockScroll(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const w = window.innerWidth - document.documentElement.clientWidth;
    const prev = [document.body.style.overflow, document.body.style.paddingRight];
    document.body.style.overflow = 'hidden';
    if (w) document.body.style.paddingRight = w + 'px';
    return () => { document.body.style.overflow = prev[0]; document.body.style.paddingRight = prev[1]; };
  }, [active]);
}

/* ---------- floating positioning (no dependency) ---------- */
export type Placement = 'bottom-start' | 'bottom' | 'bottom-end' | 'top-start' | 'top' | 'top-end' | 'right' | 'left';

function place(a: DOMRect, w: number, h: number, p: Placement, o: number) {
  const vw = window.innerWidth, vh = window.innerHeight;
  const [side, align = 'center'] = p.split('-') as [string, string?];
  const fit = (s: string) => (s === 'bottom' ? a.bottom + o + h <= vh : s === 'top' ? a.top - o - h >= 0 : s === 'right' ? a.right + o + w <= vw : a.left - o - w >= 0);
  let s = side;
  if (!fit(s)) { const flip = { bottom: 'top', top: 'bottom', left: 'right', right: 'left' }[s]!; if (fit(flip)) s = flip; }
  let x = 0, y = 0;
  if (s === 'bottom' || s === 'top') {
    y = s === 'bottom' ? a.bottom + o : a.top - o - h;
    x = align === 'start' ? a.left : align === 'end' ? a.right - w : a.left + a.width / 2 - w / 2;
  } else {
    x = s === 'right' ? a.right + o : a.left - o - w;
    y = a.top + a.height / 2 - h / 2;
  }
  x = Math.max(8, Math.min(x, vw - w - 8));
  y = Math.max(8, Math.min(y, vh - h - 8));
  return { x, y, side: s };
}

interface FloatingProps {
  anchor: RefObject<HTMLElement>;
  open: boolean;
  onClose?: () => void;
  placement?: Placement;
  offset?: number;
  matchWidth?: boolean;
  className?: string;
  role?: string;
  id?: string;
  tone?: Tone;
  closeOnOutside?: boolean;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  children: React.ReactNode;
  exitMs?: number;
}

/** Portal'd, positioned, animated surface. Used by every popup in the system. */
export function Floating({ anchor, open, onClose, placement = 'bottom-start', offset = 6, matchWidth, className, role, id, tone, closeOnOutside = true, onKeyDown, children, exitMs = 160 }: FloatingProps) {
  const { mounted, state } = usePresence(open, exitMs);
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number; side: string; w?: number } | null>(null);
  const update = useCallback(() => {
    const a = anchor.current, f = ref.current;
    if (!a || !f) return;
    const r = a.getBoundingClientRect();
    const p = place(r, f.offsetWidth, f.offsetHeight, placement, offset);
    setPos({ ...p, w: matchWidth ? r.width : undefined });
  }, [anchor, placement, offset, matchWidth]);
  useLayoutEffect(() => { if (mounted) update(); }, [mounted, update, children]);
  useEffect(() => {
    if (!mounted) return;
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    const ro = ref.current ? new ResizeObserver(update) : null;
    if (ro && ref.current) ro.observe(ref.current);
    return () => { window.removeEventListener('resize', update); window.removeEventListener('scroll', update, true); ro?.disconnect(); };
  }, [mounted, update]);
  useOutside([ref, anchor], open && closeOnOutside, () => onClose?.());
  useEscape(open && !!onClose, () => onClose?.());
  if (!mounted) return null;
  return createPortal(
    <div
      ref={ref} id={id} role={role} data-tone={toneAttr(tone)} data-state={state} data-side={pos?.side ?? 'bottom'} onKeyDown={onKeyDown}
      className={cx('v-floating', className)}
      style={{ position: 'fixed', left: pos?.x ?? 0, top: pos?.y ?? 0, width: pos?.w, visibility: pos ? 'visible' : 'hidden', zIndex: 'var(--z-pop)' as unknown as number }}
    >{children}</div>, document.body);
}

export function Portal({ children }: { children: React.ReactNode }) { return createPortal(children, document.body); }

/** Roving "which item is active" for listbox / menu keyboard nav. */
export function useRoving(count: number, isDisabled: (i: number) => boolean, loop = true) {
  const [active, setActive] = useState(-1);
  const move = useCallback((dir: 1 | -1, from?: number) => {
    setActive((cur) => {
      let i = from ?? cur;
      for (let n = 0; n < count; n++) {
        i += dir;
        if (i >= count) i = loop ? 0 : count - 1;
        if (i < 0) i = loop ? count - 1 : 0;
        if (!isDisabled(i)) return i;
      }
      return cur;
    });
  }, [count, isDisabled, loop]);
  return { active, setActive, move };
}

export function useMounted() { const [m, s] = useState(false); useEffect(() => s(true), []); return m; }

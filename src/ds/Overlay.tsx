import { cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cx, Floating, Portal, toneAttr, useControllable, useEscape, useLockScroll, usePresence, type Placement, type Tone } from './utils';
import { Icon, type IconName } from './Icon';
import { Button, IconButton } from './Button';
import { Kbd } from './Badge';
import './overlay.css';

/* ----------------------------------------------------------------- Tooltip */
export function Tooltip({ label, children, placement = 'top', delay = 350, shortcut }: { label: ReactNode; children: ReactElement; placement?: Placement; delay?: number; shortcut?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const t = useRef<number>();
  const id = useId();
  const show = () => { window.clearTimeout(t.current); t.current = window.setTimeout(() => setOpen(true), delay); };
  const hide = () => { window.clearTimeout(t.current); setOpen(false); };
  useEffect(() => () => window.clearTimeout(t.current), []);
  const child = children as ReactElement<any>;
  return (
    <>
      {cloneElement(child, {
        ref: (n: HTMLElement) => { (ref as any).current = n; const r = (child as any).ref; if (typeof r === 'function') r(n); else if (r) r.current = n; },
        onMouseEnter: (e: any) => { show(); child.props.onMouseEnter?.(e); }, onMouseLeave: (e: any) => { hide(); child.props.onMouseLeave?.(e); },
        onFocus: (e: any) => { show(); child.props.onFocus?.(e); }, onBlur: (e: any) => { hide(); child.props.onBlur?.(e); },
        onPointerDown: (e: any) => { hide(); child.props.onPointerDown?.(e); }, 'aria-describedby': open ? id : undefined,
      })}
      <Floating anchor={ref as any} open={open} placement={placement} offset={8} closeOnOutside={false} className="v-tip" role="tooltip" id={id} exitMs={140}>
        {label}{shortcut && <Kbd>{shortcut}</Kbd>}<i className="v-tip__arrow" />
      </Floating>
    </>
  );
}

/* ----------------------------------------------------------------- Popover */
export function Popover({ trigger, children, placement = 'bottom-start', open, onOpenChange, title, width = 280 }: { trigger: ReactElement; children: ReactNode; placement?: Placement; open?: boolean; onOpenChange?: (o: boolean) => void; title?: ReactNode; width?: number }) {
  const [o, set] = useControllable(open, false, onOpenChange);
  const ref = useRef<HTMLElement>(null);
  const t = trigger as ReactElement<any>;
  return (
    <>
      {cloneElement(t, { ref: (n: HTMLElement) => { (ref as any).current = n; }, 'aria-expanded': o, 'aria-haspopup': 'dialog', onClick: (e: any) => { set(!o); t.props.onClick?.(e); } })}
      <Floating anchor={ref as any} open={o} onClose={() => set(false)} placement={placement} offset={8} className="v-menu-surface v-pop" role="dialog">
        <div style={{ width }}>{title && <div className="v-pop__title">{title}</div>}<div className="v-pop__body">{children}</div></div>
      </Floating>
    </>
  );
}

/* -------------------------------------------------------------------- Menu */
export type MenuItem = { label: ReactNode; icon?: IconName; shortcut?: string; onSelect?: () => void; danger?: boolean; disabled?: boolean; checked?: boolean } | 'sep' | { heading: string };
export function Menu({ trigger, items, placement = 'bottom-start', width = 220 }: { trigger: ReactElement; items: MenuItem[]; placement?: Placement; width?: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const act = useMemo(() => items.map((it, i) => (typeof it !== 'string' && !('heading' in it) && !it.disabled ? i : -1)).filter((i) => i >= 0), [items]);
  const t = trigger as ReactElement<any>;
  useEffect(() => { if (open) setActive(act[0] ?? -1); }, [open]); // eslint-disable-line
  const key = (e: React.KeyboardEvent) => {
    const pos = act.indexOf(active);
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(act[(pos + 1) % act.length]); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive(act[(pos - 1 + act.length) % act.length]); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const it = items[active]; if (it && typeof it !== 'string' && 'label' in it) { it.onSelect?.(); setOpen(false); } }
    if (e.key === 'Tab') setOpen(false);
  };
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) requestAnimationFrame(() => menuRef.current?.focus()); }, [open]);
  return (
    <>
      {cloneElement(t, { ref: (n: HTMLElement) => { (ref as any).current = n; }, 'aria-expanded': open, 'aria-haspopup': 'menu', onClick: (e: any) => { setOpen(!open); t.props.onClick?.(e); } })}
      <Floating anchor={ref as any} open={open} onClose={() => setOpen(false)} placement={placement} offset={6} className="v-menu-surface" role="presentation">
        <div ref={menuRef} className="v-menu" role="menu" tabIndex={-1} style={{ minWidth: width }} onKeyDown={key}>
          {items.map((it, i) => {
            if (it === 'sep') return <div key={i} className="v-menu__sep" role="separator" />;
            if ('heading' in it) return <div key={i} className="v-menu__head">{it.heading}</div>;
            return (
              <button key={i} type="button" role={it.checked !== undefined ? 'menuitemcheckbox' : 'menuitem'} aria-checked={it.checked} disabled={it.disabled} className="v-menuitem" data-active={i === active || undefined} data-danger={it.danger || undefined}
                style={{ animationDelay: `${Math.min(i, 8) * 18}ms` }} onMouseMove={() => setActive(i)} onClick={() => { it.onSelect?.(); setOpen(false); }}>
                <span className="v-menuitem__ico">{it.checked ? <Icon name="check" /> : it.icon && <Icon name={it.icon} />}</span>
                <span className="v-menuitem__label">{it.label}</span>{it.shortcut && <span className="v-menuitem__kbd">{it.shortcut}</span>}
              </button>
            );
          })}
        </div>
      </Floating>
    </>
  );
}

/* ------------------------------------------------------------------- Modal */
export interface ModalProps { open: boolean; onClose: () => void; title?: ReactNode; description?: ReactNode; children?: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg'; tone?: Tone; dismissible?: boolean }
export function Modal({ open, onClose, title, description, children, footer, size = 'md', tone, dismissible = true }: ModalProps) {
  const { mounted, state } = usePresence(open, 260);
  const panel = useRef<HTMLDivElement>(null);
  const prev = useRef<HTMLElement | null>(null);
  const tid = useId();
  useLockScroll(open); useEscape(open && dismissible, onClose);
  useEffect(() => {
    if (open) { prev.current = document.activeElement as HTMLElement; requestAnimationFrame(() => (panel.current?.querySelector<HTMLElement>('[autofocus],input,textarea,select,button:not([data-close])') ?? panel.current)?.focus()); }
    else prev.current?.focus?.();
  }, [open]);
  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const f = [...panel.current!.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),select,textarea,[tabindex]:not([tabindex="-1"])')];
    if (!f.length) return; const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  if (!mounted) return null;
  return createPortal(
    <div className="v-modal" data-state={state} data-tone={toneAttr(tone)}>
      <div className="v-scrim" onClick={dismissible ? onClose : undefined} />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={title ? tid : undefined} tabIndex={-1} className={cx('v-modal__panel', `v-modal__panel--${size}`)} onKeyDown={trap}>
        <i className="v-modal__rule" />
        {(title || description) && <header className="v-modal__head"><div><h3 id={tid}>{title}</h3>{description && <p>{description}</p>}</div>{dismissible && <IconButton icon="x" label="Close" size="sm" data-close onClick={onClose} />}</header>}
        <div className="v-modal__body">{children}</div>
        {footer && <footer className="v-modal__foot">{footer}</footer>}
      </div>
    </div>, document.body);
}

/* ------------------------------------------------------------------ Drawer */
export function Drawer({ open, onClose, title, children, footer, side = 'right', width = 420 }: { open: boolean; onClose: () => void; title?: ReactNode; children?: ReactNode; footer?: ReactNode; side?: 'left' | 'right'; width?: number }) {
  const { mounted, state } = usePresence(open, 360);
  useLockScroll(open); useEscape(open, onClose);
  if (!mounted) return null;
  return createPortal(
    <div className="v-modal v-drawer" data-state={state} data-side={side}>
      <div className="v-scrim" onClick={onClose} />
      <aside role="dialog" aria-modal="true" className="v-drawer__panel" style={{ width }}>
        <header className="v-modal__head"><h3>{title}</h3><IconButton icon="x" label="Close" size="sm" onClick={onClose} /></header>
        <div className="v-modal__body">{children}</div>{footer && <footer className="v-modal__foot">{footer}</footer>}
      </aside>
    </div>, document.body);
}

/* ------------------------------------------------------------------- Toast */
export interface ToastOpts { title: ReactNode; description?: ReactNode; tone?: Tone; duration?: number; action?: { label: string; onClick: () => void } }
interface ToastItem extends ToastOpts { id: number; leaving?: boolean }
const ToastCtx = createContext<(t: ToastOpts) => number>(() => 0);
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const n = useRef(0);
  const dismiss = useCallback((id: number) => { setItems((l) => l.map((t) => (t.id === id ? { ...t, leaving: true } : t))); setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 300); }, []);
  const push = useCallback((t: ToastOpts) => { const id = ++n.current; setItems((l) => [...l.slice(-4), { ...t, id }]); return id; }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <Portal><div className="v-toasts" aria-live="polite">{items.map((t) => <ToastView key={t.id} t={t} onClose={() => dismiss(t.id)} />)}</div></Portal>
    </ToastCtx.Provider>
  );
}
function ToastView({ t, onClose }: { t: ToastItem; onClose: () => void }) {
  const [paused, setPaused] = useState(false);
  const dur = t.duration ?? 5000;
  const left = useRef(dur); const last = useRef(performance.now());
  useEffect(() => {
    if (paused || !dur) return; last.current = performance.now();
    const id = window.setTimeout(onClose, left.current);
    return () => { window.clearTimeout(id); left.current -= performance.now() - last.current; };
  }, [paused]); // eslint-disable-line
  const icon: IconName = t.tone === 'green' ? 'check' : t.tone === 'red' ? 'x' : t.tone === 'warn' ? 'alert' : 'info';
  return (
    <div className="v-toast" role="status" data-tone={toneAttr(t.tone)} data-leaving={t.leaving || undefined} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <span className="v-toast__ico"><Icon name={icon} size={14} /></span>
      <div className="v-toast__body"><b>{t.title}</b>{t.description && <p>{t.description}</p>}{t.action && <button type="button" onClick={() => { t.action!.onClick(); onClose(); }}>{t.action.label}</button>}</div>
      <button type="button" className="v-toast__x" aria-label="Dismiss" onClick={onClose}><Icon name="x" size={12} /></button>
      {dur > 0 && <i className="v-toast__time" style={{ animationDuration: dur + 'ms', animationPlayState: paused ? 'paused' : 'running' }} />}
    </div>
  );
}

/* --------------------------------------------------------- CommandPalette */
export interface Command { id: string; label: string; icon?: IconName; hint?: string; group?: string; shortcut?: string; run: () => void }
export function CommandPalette({ open, onClose, commands, placeholder = 'Type a command or search…' }: { open: boolean; onClose: () => void; commands: Command[]; placeholder?: string }) {
  const [q, setQ] = useState(''); const [i, setI] = useState(0);
  const list = useMemo(() => commands.filter((c) => (c.label + ' ' + (c.hint ?? '')).toLowerCase().includes(q.toLowerCase())), [commands, q]);
  useEffect(() => { if (open) { setQ(''); setI(0); } }, [open]);
  useEffect(() => setI(0), [q]);
  const run = (c?: Command) => { if (!c) return; onClose(); setTimeout(c.run, 120); };
  const { mounted, state } = usePresence(open, 220);
  useLockScroll(open); useEscape(open, onClose);
  if (!mounted) return null;
  let lastG: string | undefined;
  return createPortal(
    <div className="v-modal v-cmd" data-state={state}>
      <div className="v-scrim" onClick={onClose} />
      <div className="v-modal__panel v-cmd__panel" role="dialog" aria-modal="true" aria-label="Command palette">
        <div className="v-cmd__in"><Icon name="search" size={16} />
          <input autoFocus value={q} placeholder={placeholder} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(list.length - 1, x + 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)); } if (e.key === 'Enter') run(list[i]);
          }} /><Kbd>esc</Kbd></div>
        <div className="v-cmd__list" role="listbox">
          {list.length === 0 && <div className="v-list__empty">Nothing found for “{q}”</div>}
          {list.map((c, n) => { const head = c.group && c.group !== lastG; lastG = c.group; return (
            <div key={c.id}>{head && <div className="v-list__group">{c.group}</div>}
              <button type="button" role="option" aria-selected={n === i} className="v-menuitem" data-active={n === i || undefined} onMouseMove={() => setI(n)} onClick={() => run(c)}>
                <span className="v-menuitem__ico">{c.icon && <Icon name={c.icon} />}</span><span className="v-menuitem__label">{c.label}</span>{c.hint && <span className="v-menuitem__hint">{c.hint}</span>}{c.shortcut && <span className="v-menuitem__kbd">{c.shortcut}</span>}
              </button></div>); })}
        </div>
        <div className="v-cmd__foot"><span><Kbd>↑</Kbd><Kbd>↓</Kbd> navigate</span><span><Kbd>⏎</Kbd> run</span></div>
      </div>
    </div>, document.body);
}

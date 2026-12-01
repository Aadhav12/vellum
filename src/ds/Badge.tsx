import { type ReactNode, type ButtonHTMLAttributes } from 'react';
import { cx, toneAttr, type Tone } from './utils';
import { Icon } from './Icon';
import './badge.css';

export interface TagProps { tone?: Tone; solid?: boolean; children: ReactNode; onRemove?: () => void; dot?: boolean; className?: string; icon?: string }
export function Tag({ tone = 'neutral', solid, children, onRemove, dot, className, icon }: TagProps) {
  return (
    <span data-tone={toneAttr(tone)} className={cx('v-tag', tone === 'neutral' && 'v-tag--neutral', solid && 'v-tag--solid', className)}>
      {dot && <i className="v-tag__dot" />}{icon && <Icon name={icon} size={11} />}{children}
      {onRemove && <button type="button" className="v-tag__x" onClick={onRemove} aria-label="Remove"><Icon name="x" size={10} /></button>}
    </span>
  );
}

/** Toggleable filter chip. */
export function Chip({ selected, tone, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean; tone?: Tone }) {
  return (
    <button type="button" aria-pressed={!!selected} data-tone={toneAttr(tone)} className={cx('v-chip', className)} {...rest}>
      <span className="v-chip__tick"><Icon name="check" size={11} /></span>{children}
    </button>
  );
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) { return <kbd className={cx('v-kbd', className)}>{children}</kbd>; }

/** Count / status badge that wraps another element. */
export function Badge({ count, dot, tone = 'accent', max = 99, children }: { count?: number; dot?: boolean; tone?: Tone; max?: number; children: ReactNode }) {
  const show = dot || (count ?? 0) > 0;
  return (
    <span className="v-badge" data-tone={toneAttr(tone)}>
      {children}
      <span key={count} className={cx('v-badge__b', dot && 'v-badge__b--dot')} data-show={show || undefined}>{!dot && (count! > max ? `${max}+` : count)}</span>
    </span>
  );
}

export function Avatar({ name, src, size = 32, tone, className }: { name: string; src?: string; size?: number; tone?: Tone; className?: string }) {
  const hues: Tone[] = ['rose', 'orange', 'yellow', 'lime', 'green', 'jade', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'magenta', 'clay', 'amber', 'olive', 'azure', 'plum'];
  let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const t = tone ?? hues[h % hues.length];
  const initials = name.split(/\s+/).slice(0, 2).map((s) => s[0]).join('').toUpperCase();
  return (
    <span data-tone={toneAttr(t)} className={cx('v-avatar', className)} style={{ width: size, height: size, fontSize: size * 0.38 }} title={name}>
      {src ? <img src={src} alt={name} /> : initials}
    </span>
  );
}
export function AvatarGroup({ people, size = 32, max = 4 }: { people: string[]; size?: number; max?: number }) {
  return (
    <span className="v-avatars">
      {people.slice(0, max).map((p) => <Avatar key={p} name={p} size={size} />)}
      {people.length > max && <span className="v-avatar v-avatar--more" style={{ width: size, height: size, fontSize: size * 0.34 }}>+{people.length - max}</span>}
    </span>
  );
}

export function Divider({ children, vertical, className }: { children?: ReactNode; vertical?: boolean; className?: string }) {
  if (vertical) return <span role="separator" aria-orientation="vertical" className={cx('v-divider-v', className)} />;
  return <div role="separator" className={cx('v-divider', children && 'v-divider--label', className)}>{children && <span>{children}</span>}</div>;
}

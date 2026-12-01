import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cx, toneAttr, type Size, type Tone } from './utils';
import { Icon, type IconName } from './Icon';
import { Spinner } from './Feedback';
import './button.css';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'accent' | 'outline' | 'soft' | 'ghost' | 'danger' | 'link';
  tone?: Tone;
  size?: Size | 'xs';
  loading?: boolean;
  icon?: IconName;
  iconRight?: IconName;
  block?: boolean;
  kbd?: string;
}

/**
 * Hover: primary + accent lift on an offset ink shadow; outline fills from the
 * bottom edge; ghost draws an underline; every arrow icon nudges forward.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'outline', tone, size = 'md', loading, icon, iconRight, block, kbd, className, children, disabled, type = 'button', ...rest }, ref) {
  return (
    <button ref={ref} type={type} data-tone={toneAttr(tone)} data-loading={loading || undefined} disabled={disabled || loading}
      className={cx('v-btn', `v-btn--${variant}`, `v-btn--${size}`, block && 'v-btn--block', className)} {...rest}>
      <span className="v-btn__bg" aria-hidden="true" />
      {loading ? <Spinner size={size === 'lg' ? 16 : 13} className="v-btn__spin" /> : icon && <Icon name={icon} className="v-btn__ico" />}
      {children != null && <span className="v-btn__label">{children}</span>}
      {iconRight && <Icon name={iconRight} className="v-btn__ico v-btn__ico--r" />}
      {kbd && <span className="v-btn__kbd">{kbd}</span>}
    </button>
  );
});

export interface IconButtonProps extends Omit<ButtonProps, 'icon' | 'iconRight' | 'children' | 'kbd' | 'block'> { icon: IconName; label: string; active?: boolean }
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton({ icon, label, active, className, variant = 'ghost', ...rest }, ref) {
  return <Button ref={ref} variant={variant} icon={icon} aria-label={label} title={label} aria-pressed={active} className={cx('v-btn--icon', className)} {...rest} />;
});

export function ButtonGroup({ children, className, attached = true }: { children: ReactNode; className?: string; attached?: boolean }) {
  return <div role="group" className={cx('v-btngroup', attached && 'v-btngroup--attached', className)}>{children}</div>;
}

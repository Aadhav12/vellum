import type { SVGProps } from 'react';

const P: Record<string, string> = {
  check: 'M3.5 8.5l3 3 6-7',
  x: 'M4 4l8 8M12 4l-8 8',
  plus: 'M8 3v10M3 8h10',
  minus: 'M3 8h10',
  chevDown: 'M3.5 6l4.5 4.5L12.5 6',
  chevUp: 'M3.5 10l4.5-4.5L12.5 10',
  chevLeft: 'M10 3.5L5.5 8l4.5 4.5',
  chevRight: 'M6 3.5L10.5 8 6 12.5',
  chevsLeft: 'M8.5 3.5L4 8l4.5 4.5M13 3.5L8.5 8l4.5 4.5',
  chevsRight: 'M7.5 3.5L12 8l-4.5 4.5M3 3.5L7.5 8 3 12.5',
  arrowRight: 'M2.5 8h11M9 3.5L13.5 8 9 12.5',
  arrowLeft: 'M13.5 8h-11M7 3.5L2.5 8 7 12.5',
  arrowUp: 'M8 13.5v-11M3.5 7L8 2.5 12.5 7',
  arrowDown: 'M8 2.5v11M3.5 9L8 13.5 12.5 9',
  search: 'M7 12A5 5 0 107 2a5 5 0 000 10zM10.6 10.6L14 14',
  calendar: 'M2.5 3.5h11v10h-11zM2.5 6.5h11M5.5 1.5v3M10.5 1.5v3',
  clock: 'M8 14A6 6 0 108 2a6 6 0 000 12zM8 4.5V8l2.5 1.5',
  eye: 'M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8zM8 10a2 2 0 100-4 2 2 0 000 4z',
  eyeOff: 'M2 2l12 12M6.4 3.8A6.6 6.6 0 018 3.5c4 0 6.5 4.5 6.5 4.5a11 11 0 01-2 2.5M4 5.5C2.5 6.6 1.5 8 1.5 8S4 12.5 8 12.5c1 0 1.9-.3 2.7-.7M6.8 6.8a2 2 0 002.4 2.4',
  info: 'M8 14A6 6 0 108 2a6 6 0 000 12zM8 7.2V11M8 4.9v.1',
  alert: 'M8 2l6.5 11.5h-13zM8 6.5v3M8 11.5v.1',
  star: 'M8 1.8l1.9 4 4.3.5-3.2 3 .9 4.3L8 11.4 4.1 13.6 5 9.3 1.8 6.3l4.3-.5z',
  upload: 'M8 11V2.5M4.5 6L8 2.5 11.5 6M2.5 10.5v3h11v-3',
  file: 'M3.5 1.5h6l3 3v10h-9zM9.5 1.5v3h3',
  trash: 'M2.5 4h11M6 4V2h4v2M4 4l.6 9.5h6.8L12 4',
  edit: 'M2.5 13.5l.7-3L10.5 3.2l2.3 2.3L5.5 12.8zM9 4.7l2.3 2.3',
  copy: 'M5.5 5.5h8v8h-8zM2.5 10.5v-8h8',
  settings: 'M8 10.2a2.2 2.2 0 100-4.4 2.2 2.2 0 000 4.4zM8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4',
  user: 'M8 7.5a2.8 2.8 0 100-5.6 2.8 2.8 0 000 5.6zM2.5 14c.4-2.6 2.6-4 5.5-4s5.1 1.4 5.5 4',
  mail: 'M1.5 3.5h13v9h-13zM1.5 4l6.5 5 6.5-5',
  lock: 'M3.5 7h9v6.5h-9zM5.5 7V4.8a2.5 2.5 0 015 0V7',
  menu: 'M2 4h12M2 8h12M2 12h12',
  more: 'M3 8h.1M8 8h.1M13 8h.1',
  home: 'M2 7.5L8 2l6 5.5M3.5 6.5v7h9v-7',
  heart: 'M8 13.5S2 10 2 5.8A3.3 3.3 0 018 4.3a3.3 3.3 0 016 1.5C14 10 8 13.5 8 13.5z',
  bell: 'M3.5 11.5V7a4.5 4.5 0 019 0v4.5l1 1h-11zM6.5 14h3',
  filter: 'M2 3h12l-4.5 5.5V13l-3-1.5V8.5z',
  download: 'M8 2.5v8M4.5 7L8 10.5 11.5 7M2.5 12.5v1h11v-1',
  link: 'M6.5 9.5l3-3M5.5 7.5l-1.8 1.8a2.4 2.4 0 003.4 3.4l1.8-1.8M10.5 8.5l1.8-1.8a2.4 2.4 0 00-3.4-3.4L7.1 5.1',
  play: 'M4.5 2.5l9 5.5-9 5.5z',
  refresh: 'M13.5 8A5.5 5.5 0 114.6 3.7M13.5 2.5v3.2h-3.2',
  sun: 'M8 10.8a2.8 2.8 0 100-5.6 2.8 2.8 0 000 5.6zM8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3 3l1.1 1.1M11.9 11.9L13 13M3 13l1.1-1.1M11.9 4.1L13 3',
  moon: 'M13.5 9.5A5.8 5.8 0 016.5 2.5a5.8 5.8 0 107 7z',
  command: 'M5.5 5.5v5h5v-5zM5.5 5.5v-2a1.5 1.5 0 10-1.5 1.5h1.5M10.5 5.5h1.5A1.5 1.5 0 1010.5 4v1.5M5.5 10.5H4a1.5 1.5 0 101.5 1.5v-1.5M10.5 10.5v1.5a1.5 1.5 0 101.5-1.5h-1.5',
  grid: 'M2.5 2.5h4.5v4.5h-4.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5h-4.5zM9 9h4.5v4.5H9z',
  list: 'M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.1M2.5 8h.1M2.5 12h.1',
  flag: 'M3.5 14V2h8l-1.5 3 1.5 3h-8',
  sparkle: 'M8 1.5l1.4 4.6 4.6 1.4-4.6 1.4L8 13.5 6.6 8.9 2 7.5l4.6-1.4z',
  keyboard: 'M1.5 4h13v8h-13zM4 7h.1M6.5 7h.1M9 7h.1M11.5 7h.1M4.5 9.8h7',
  headphones: 'M2.5 10V8a5.5 5.5 0 0111 0v2M2.5 9.5h2v4h-2zM11.5 9.5h2v4h-2z',
  loop: 'M3 8a5 5 0 019.2-2.7M13 8a5 5 0 01-9.2 2.7M12.5 2.5v3h-3M3.5 13.5v-3h3',
};

export type IconName = keyof typeof P;
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> { name: IconName | (string & {}); size?: number }

/** 16-unit grid, 1.5px stroke, square caps and mitred joins to match the square UI. */
export function Icon({ name, size = 16, ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" focusable="false" {...rest}>
      <path d={P[name] ?? ''} />
    </svg>
  );
}
export const iconNames = Object.keys(P);

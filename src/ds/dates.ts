/** Tiny local-time date helpers (no dependency, no timezone surprises). */
export const day0 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const addMonths = (d: Date, n: number) => { const x = new Date(d.getFullYear(), d.getMonth() + n, 1); const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(d.getDate(), last)); return x; };
export const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
export const same = (a?: Date | null, b?: Date | null) => !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
export const cmp = (a: Date, b: Date) => day0(a).getTime() - day0(b).getTime();
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromIso = (s: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
export const between = (d: Date, a: Date, b: Date) => cmp(d, a) >= 0 && cmp(d, b) <= 0;

export function monthGrid(view: Date, weekStartsOn: 0 | 1): Date[] {
  const first = startOfMonth(view);
  const lead = (first.getDay() - weekStartsOn + 7) % 7;
  return Array.from({ length: 42 }, (_, i) => addDays(first, i - lead));
}
export function weekdayNames(locale: string, weekStartsOn: 0 | 1, width: 'narrow' | 'short' = 'short') {
  const f = new Intl.DateTimeFormat(locale, { weekday: width });
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(2023, 0, 1 + ((i + weekStartsOn) % 7))));
}
export const monthName = (locale: string, m: number, width: 'long' | 'short' = 'long') => new Intl.DateTimeFormat(locale, { month: width }).format(new Date(2023, m, 1));

export function formatDate(d: Date | null | undefined, locale: string, opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' }) {
  return d ? new Intl.DateTimeFormat(locale, opts).format(d) : '';
}
/** Forgiving parser: ISO, d.m.y, d/m/y (m/d/y for en-US), or anything Date.parse understands. */
export function parseDate(s: string, locale: string): Date | null {
  s = s.trim(); if (!s) return null;
  const i = fromIso(s); if (i) return i;
  const m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/.exec(s);
  if (m) {
    let [a, b, y] = [+m[1], +m[2], +m[3]]; if (y < 100) y += 2000;
    const us = locale === 'en-US'; const dd = us ? b : a, mm = us ? a : b;
    const d = new Date(y, mm - 1, dd); return d.getMonth() === mm - 1 && d.getDate() === dd ? d : null;
  }
  const t = Date.parse(s + (/\d{4}/.test(s) ? '' : ` ${new Date().getFullYear()}`));
  return isNaN(t) ? null : day0(new Date(t));
}

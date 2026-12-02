import { locale } from '@/i18n';
export function fmtDate(d: Date) {
  return d.toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' });
}

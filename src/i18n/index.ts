import { useSyncExternalStore } from 'react';
import { fr as dfFr } from 'date-fns/locale';
import { FR, FR_TEMPLATES } from './fr';

export type Lang = 'en' | 'fr';
const KEY = 'neema:lang';

function initial(): Lang {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) { const v = JSON.parse(raw); if (v === 'en' || v === 'fr') return v; }
  } catch { /* storage unavailable */ }
  if (typeof navigator !== 'undefined' && /^fr\b/i.test(navigator.language ?? '')) return 'fr';
  return 'en';
}

let current: Lang = typeof window === 'undefined' ? 'en' : initial();
const listeners = new Set<() => void>();
if (typeof document !== 'undefined') document.documentElement.lang = current;

/** Change the app language everywhere (landing, sign-up and the app share it) and remember it on this device. */
export function setLanguage(lang: Lang) {
  if (lang !== 'en' && lang !== 'fr') return;
  try { window.localStorage.setItem(KEY, JSON.stringify(lang)); } catch { /* keep in memory only */ }
  if (lang === current) return;
  current = lang;
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
  listeners.forEach((fn) => fn());
}
export function getLanguage(): Lang { return current; }
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
/** The current language; components re-render when it changes. */
export function useLang(): Lang { return useSyncExternalStore(subscribe, () => current, () => current); }
/** date-fns options so month and day names follow the language. */
export function dfOpts() { return current === 'fr' ? { locale: dfFr } : {}; }
/** Locale for dates and numbers. */
export function locale(): string { return current === 'fr' ? 'fr-FR' : 'en-GB'; }

// ---------------------------------------------------------------------------
// Templates such as "Week {0} · Trimester {1}" become anchored regular expressions.
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
type Compiled = { re: RegExp; out: string; slots: number[]; weight: number };
const compiled: Compiled[] = Object.entries(FR_TEMPLATES)
  .map(([src, out]) => ({
    re: new RegExp('^' + src.split(/\{\d\}/).map(escape).join('([\\s\\S]+?)') + '$'),
    out,
    slots: [...src.matchAll(/\{(\d)\}/g)].map((m) => Number(m[1])),
    weight: src.replace(/\{\d\}/g, '').length,
  }))
  .sort((a, b) => b.weight - a.weight);

const cache = new Map<string, string>();
/** Strings with no French yet (inspected by the French QA run). */
export const missing = new Set<string>();

function translateCore(s: string): string {
  const exact = FR[s];
  if (exact !== undefined) return exact;
  for (const c of compiled) {
    const m = c.re.exec(s);
    if (!m) continue;
    // Capture groups follow the order of {n} in the English source; the French may reorder them.
    return c.out.replace(/\{(\d)\}/g, (_, n: string) => tr(m[c.slots.indexOf(Number(n)) + 1] ?? ''));
  }
  if (/[A-Za-z]{2}/.test(s)) missing.add(s);
  return s;
}

/** Translate a piece of UI text. Anything that is not a string (elements, numbers, null) passes through unchanged. */
export function tr<T>(value: T): T {
  if (current === 'en' || typeof value !== 'string' || !value) return value;
  const hit = cache.get(value);
  if (hit !== undefined) return hit as unknown as T;
  const lead = value.match(/^\s*/)![0];
  const trail = value.match(/\s*$/)![0];
  const core = value.slice(lead.length, value.length - trail.length);
  const out = core ? lead + translateCore(core) + trail : value;
  cache.set(value, out);
  return out as unknown as T;
}

// Used by the French QA run to list untranslated text and to switch language.
if (typeof window !== 'undefined') Object.assign(window, { __neemaMissing: missing, __neemaSetLang: setLanguage });

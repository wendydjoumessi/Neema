import { cn } from '@/lib/utils';
import { setLanguage, useLang, type Lang } from './index';

/** A compact EN | FR switch for screens shown before sign-in. */
export function LanguageSwitch({ className }: { className?: string }) {
  const lang = useLang();
  const opts: { id: Lang; label: string; name: string }[] = [{ id: 'en', label: 'EN', name: 'English' }, { id: 'fr', label: 'FR', name: 'Français' }];
  return (
    <div role="radiogroup" aria-label={lang === 'fr' ? 'Langue' : 'Language'} className={cn('flex flex-none items-center rounded-full bg-neema-sand p-1', className)}>
      {opts.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={lang === o.id} aria-label={o.name} lang={o.id} onClick={() => setLanguage(o.id)}
          className={cn('flex h-10 min-w-[44px] items-center justify-center rounded-full px-2.5 text-[13px] font-bold transition-colors duration-200',
            lang === o.id ? 'bg-white text-neema-dark shadow-sm' : 'text-neema-muted-strong')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

import { tr } from '@/i18n';
import { Home, CalendarDays, BriefcaseMedical, User } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  isPartnerMode?: boolean;
}

// Mothers use the Neema app shell (src/neema/NeemaApp.tsx); this bar serves partners.
const tabs = [
  { id: 'home', label: 'Today', Icon: Home },
  { id: 'week', label: 'Week', Icon: CalendarDays },
  { id: 'ready', label: 'Be ready', Icon: BriefcaseMedical },
  { id: 'profile', label: 'Profile', Icon: User },
];

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  return (
    <nav aria-label={tr("Main")} style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }} className="grid flex-none border-t border-neema-line bg-white px-1 pb-2.5 pt-1.5">
      {tabs.map(({ id, label, Icon }) => {
        const on = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            aria-current={on ? 'page' : undefined}
            onClick={() => onTabChange(id)}
            className={cn('flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[13px] font-semibold leading-4 transition-colors duration-150', on ? 'text-neema-primary' : 'text-neema-muted')}
          >
            <span className={cn('flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-200', on && 'bg-neema-primary-soft')}><Icon aria-hidden="true" className="h-6 w-6" /></span>
            {tr(label)}
          </button>
        );
      })}
    </nav>
  );
}

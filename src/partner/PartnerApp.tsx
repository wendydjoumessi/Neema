import { useState } from 'react';
import type { PregnancyData, User } from '@/types/pregnancy';
import { MobileLayout } from '@/components/layout/MobileLayout';
import { TodayTab } from './TodayTab';
import { WeekTab } from './WeekTab';
import { ReadyTab } from './ReadyTab';
import { ProfileTab } from './ProfileTab';
import { usePartnerPlan } from './usePartnerPlan';

export type PartnerTab = 'home' | 'week' | 'ready' | 'profile';

/** The support person's app: Today, Week, Be ready and Profile, in the shared Neema frame. */
export function PartnerApp({ user, pregnancy, motherName, relationship, signedIn, onEnterCode, onEndLink, onLogout }: {
  user: User | null;
  pregnancy: PregnancyData;
  motherName: string;
  relationship: string;
  signedIn: boolean;
  onEnterCode: () => void;
  onEndLink: () => Promise<void>;
  onLogout: () => void;
}) {
  const [tab, setTab] = useState<PartnerTab>('home');
  const [anchor, setAnchor] = useState<string | undefined>();
  const planState = usePartnerPlan(user?.id || 'guest');
  const first = (user?.name || '').split(' ')[0];

  const go = (next: PartnerTab, a?: string) => { setAnchor(a); setTab(next); };

  return (
    <MobileLayout activeTab={tab} onTabChange={(t) => go(t as PartnerTab)} isPartnerMode>
      <div key={tab} className="neema-fade">
        {tab === 'home' && <TodayTab pregnancy={pregnancy} name={signedIn ? first : ''} motherName={motherName} planState={planState} onOpen={go} />}
        {tab === 'week' && <WeekTab pregnancy={pregnancy} />}
        {tab === 'ready' && <ReadyTab pregnancy={pregnancy} planState={planState} anchor={anchor} />}
        {tab === 'profile' && (
          <ProfileTab user={user} pregnancy={pregnancy} relationship={relationship} motherName={motherName} signedIn={signedIn}
            planState={planState} onEnterCode={onEnterCode} onEndLink={onEndLink} onLogout={onLogout} />
        )}
      </div>
    </MobileLayout>
  );
}

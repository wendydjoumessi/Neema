import { dfOpts, setLanguage, tr, useLang } from '@/i18n';
import { useState } from 'react';
import { format } from 'date-fns';
import { Bell, HeartHandshake, Languages, LogOut } from 'lucide-react';
import type { PregnancyData, User } from '@/types/pregnancy';
import { Card, H2, Segmented, SwitchRow } from '@/neema/ui';
import { RELATIONSHIP_LABEL } from './content';
import type { usePartnerPlan } from './usePartnerPlan';

/** Support person's profile: who they are, who they support, alerts, language. */
export function ProfileTab({ user, pregnancy, relationship, motherName, signedIn, planState, onEnterCode, onEndLink, onLogout }: {
  user: User | null;
  pregnancy: PregnancyData;
  relationship: string;
  motherName: string;
  signedIn: boolean;
  planState: ReturnType<typeof usePartnerPlan>;
  onEnterCode: () => void;
  onEndLink: () => Promise<void>;
  onLogout: () => void;
}) {
  const lang = useLang();
  const { plan, update } = planState;
  const [confirmEnd, setConfirmEnd] = useState(false);
  const name = user?.name || 'Support person';
  const initials = name.split(' ').map((p) => p.charAt(0)).join('').slice(0, 2).toUpperCase();
  const sharing = pregnancy.id !== 'demo';

  return (
    <div className="flex flex-col gap-4 bg-neema-cream p-4 pb-8 font-sans text-neema-ink [&>*]:shrink-0">
      <h1 className="text-[26px] font-bold leading-8">{tr('Profile')}</h1>

      <Card className="flex flex-col items-center gap-1.5 py-6 text-center">
        <div aria-hidden="true" className="mb-1 flex h-20 w-20 items-center justify-center rounded-full bg-neema-lilac text-[28px] font-bold text-neema-lilac-ink">{initials}</div>
        <div className="text-xl font-bold leading-7">{name}</div>
        {signedIn && user?.username && <div className="text-neema-muted-strong">@{user.username}</div>}
        {signedIn && user?.email && <div className="break-all text-[15px] text-neema-muted-strong">{user.email}</div>}
        <span className="mt-1 rounded-full bg-neema-lilac px-3 py-1 text-[13px] font-semibold text-neema-lilac-ink">{tr(signedIn ? (RELATIONSHIP_LABEL[relationship] ?? 'Support person') : 'Guest · sample information')}</span>
      </Card>

      <Card className="flex flex-col gap-3">
        <H2 className="flex items-center gap-2"><HeartHandshake aria-hidden="true" className="h-5 w-5 text-neema-primary" />{tr('Who you support')}</H2>
        {motherName ? (
          <>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-neema-cream px-4 py-3">
              <div className="min-w-0">
                <div className="font-semibold">{motherName}</div>
                <div className="text-[15px] text-neema-muted-strong">{tr(sharing ? `Due ${format(pregnancy.dueDate, 'd MMMM yyyy', dfOpts())}` : 'Not sharing a pregnancy right now')}</div>
              </div>
              <span className="flex-none rounded-full bg-neema-success-soft px-2.5 py-1 text-[13px] font-semibold text-neema-success-ink">{tr('Linked')}</span>
            </div>
            <p className="text-[15px] leading-[22px] text-neema-muted-strong">{tr('She decides what you can see, and can stop sharing at any time.')}</p>
            {confirmEnd ? (
              <div className="flex flex-col gap-2 rounded-2xl bg-neema-primary-soft p-3">
                <p className="font-semibold">{tr('Stop following her? She can invite you again later.')}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setConfirmEnd(false)} className="min-h-[48px] rounded-xl border border-neema-border bg-white font-semibold">{tr('Cancel')}</button>
                  <button type="button" onClick={() => onEndLink()} className="min-h-[48px] rounded-xl bg-neema-dark font-semibold text-neema-cream">{tr('Unlink')}</button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmEnd(true)} className="min-h-[44px] self-start font-semibold text-neema-dark hover:underline">{tr('Unlink')}</button>
            )}
          </>
        ) : (
          <>
            <p className="text-neema-muted-strong">{tr('Not linked yet. Ask the mother for her code: she creates it in Neema under Profile › Invite a support person.')}</p>
            {signedIn && <button type="button" onClick={onEnterCode} className="min-h-[52px] rounded-xl bg-neema-dark px-4 font-semibold text-neema-cream">{tr('Enter her code')}</button>}
          </>
        )}
      </Card>

      <Card className="flex flex-col px-5 py-4">
        <H2 className="mb-1 flex items-center gap-2"><Bell aria-hidden="true" className="h-5 w-5 text-neema-primary" />{tr('Alerts')}</H2>
        <SwitchRow label="Emergency alerts" sub="If she uses SOS, you are told straight away" on={plan.alerts} onToggle={() => update({ alerts: !plan.alerts })} className="min-h-[68px] border-b border-neema-line py-2.5" />
        <SwitchRow label="Weekly update" sub="Her week, baby’s growth and how to help" on={plan.weekly} onToggle={() => update({ weekly: !plan.weekly })} className="min-h-[68px] py-2.5" />
      </Card>

      <Card className="flex flex-col gap-2.5">
        <H2 className="flex items-center gap-2"><Languages aria-hidden="true" className="h-5 w-5 text-neema-primary" />{tr('Language')}</H2>
        <Segmented role="radiogroup" label="Language" value={lang} onChange={setLanguage} options={[{ id: 'en', label: 'English' }, { id: 'fr', label: 'Français' }]} />
      </Card>

      <button type="button" onClick={onLogout} className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl border-2 border-neema-ink bg-white font-semibold">
        <LogOut aria-hidden="true" className="h-5 w-5" />{tr('Log out')}</button>
      <p className="text-center text-[13px] font-medium leading-[18px] text-neema-muted">{tr('Neema 1.0 · Educational information only.')}</p>
    </div>
  );
}

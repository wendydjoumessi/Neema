import { dfOpts, setLanguage, tr, useLang } from '@/i18n';
import { useState } from 'react';
import { LogOut, Link2, Bell, Languages } from 'lucide-react';
import { format } from 'date-fns';
import { User, PregnancyData } from '@/types/pregnancy';
import { Card, H1, H2, Segmented, SwitchRow } from '@/neema/ui';

interface ProfileScreenProps {
  user: User | null;
  pregnancy: PregnancyData | null;
  isPartnerMode: boolean;
  onTogglePartnerMode: () => void;
  onLogout: () => void;
  motherName?: string;
  signedIn?: boolean;
  onEnterCode?: () => void;
  onEndLink?: () => Promise<void>;
}

/** Profile for partners and support persons. Mothers use the Neema Profile tab. */
export function ProfileScreen({ user, pregnancy, onLogout, motherName = '', signedIn = false, onEnterCode, onEndLink }: ProfileScreenProps) {
  const [alerts, setAlerts] = useState(true);
  const [weekly, setWeekly] = useState(true);
  const [sms, setSms] = useState(false);
  const lang = useLang();
  const [confirmEnd, setConfirmEnd] = useState(false);
  const name = user?.name || 'Support person';
  const initials = name.split(' ').map((p) => p.charAt(0)).join('').slice(0, 2).toUpperCase();
  const linked = !!motherName;

  return (
    <div className="flex flex-col gap-4 bg-neema-cream p-4 pb-8 font-sans text-neema-ink [&>*]:shrink-0">
      <H1>{tr("Profile & settings")}</H1>

      <Card className="flex items-center gap-3.5">
        <div aria-hidden="true" className="flex h-16 w-16 flex-none items-center justify-center rounded-full bg-neema-lilac text-2xl font-bold text-neema-lilac-ink">{tr(initials)}</div>
        <div className="min-w-0">
          <div className="text-lg font-semibold leading-6">{tr(name)}</div>
          {user?.username && <div className="break-all text-neema-muted">@{user.username}</div>}
          {user?.email && <div className="break-all text-neema-muted">{user.email}</div>}
          <div className="text-[15px] font-medium text-neema-lilac-ink">{tr("Support person")}</div>
        </div>
      </Card>

      <Card className="flex flex-col gap-2">
        <H2 className="flex items-center gap-2"><Link2 className="h-5 w-5 text-neema-primary" />{tr("Who you support")}</H2>
        {linked ? (
          <>
            <p>{tr(pregnancy && pregnancy.id !== 'demo'
              ? `You support ${motherName}. Her pregnancy is due on ${format(pregnancy.dueDate, 'd MMMM yyyy', dfOpts())}. She decides what you can see.`
              : `You are linked to ${motherName}. She isn’t sharing a pregnancy right now.`)}</p>
            {confirmEnd ? (
              <div className="flex flex-col gap-2 rounded-2xl bg-neema-primary-soft p-3">
                <p className="font-semibold">{tr("Stop following her? She can invite you again later.")}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setConfirmEnd(false)} className="min-h-[48px] rounded-xl border border-neema-border bg-white font-semibold">{tr("Cancel")}</button>
                  <button type="button" onClick={() => onEndLink?.()} className="min-h-[48px] rounded-xl bg-neema-dark font-semibold text-neema-cream">{tr("Unlink")}</button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmEnd(true)} className="min-h-[44px] self-start font-semibold text-neema-dark hover:underline">{tr("Unlink")}</button>
            )}
          </>
        ) : (
          <>
            <p className="text-neema-muted-strong">{tr("Not linked yet. Ask the mother for her code: she creates it in Neema under Profile › Invite a support person.")}</p>
            {signedIn && onEnterCode && (
              <button type="button" onClick={onEnterCode} className="min-h-[48px] self-start rounded-xl bg-neema-dark px-4 font-semibold text-neema-cream">{tr("Enter her code")}</button>
            )}
          </>
        )}
      </Card>

      <Card className="flex flex-col px-5 py-4">
        <H2 className="mb-1 flex items-center gap-2"><Bell className="h-5 w-5 text-neema-primary" />{tr("Notifications")}</H2>
        <SwitchRow label="Emergency alerts" sub="If she uses SOS, you are told straight away" on={alerts} onToggle={() => setAlerts(!alerts)} className="min-h-[68px] border-b border-neema-line py-2.5" />
        <SwitchRow label="Weekly update" sub="Her week, baby’s growth and how to help" on={weekly} onToggle={() => setWeekly(!weekly)} className="min-h-[68px] border-b border-neema-line py-2.5" />
        <SwitchRow label="Also send by SMS" sub="For when you have no data" on={sms} onToggle={() => setSms(!sms)} className="min-h-[68px] py-2.5" />
      </Card>

      <Card className="flex flex-col gap-2.5">
        <H2 className="flex items-center gap-2"><Languages className="h-5 w-5 text-neema-primary" />{tr("Language")}</H2>
        <Segmented role="radiogroup" label="Language" value={lang} onChange={setLanguage} options={[{ id: 'en', label: 'English' }, { id: 'fr', label: 'Français' }]} />
      </Card>

      {/* TODO: save these settings to the partner's account once sign-in is connected to Supabase. */}
      <button type="button" onClick={onLogout} className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl border-2 border-neema-ink bg-white font-semibold tracking-wide">
        <LogOut className="h-5 w-5" />{tr("LOG OUT")}</button>
      <p className="text-center text-[13px] font-medium leading-[18px] text-neema-muted">{tr("Neema 1.0 · Educational information only.")}</p>
    </div>
  );
}

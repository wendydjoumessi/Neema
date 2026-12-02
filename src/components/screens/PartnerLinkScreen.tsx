import { tr } from '@/i18n';
import { useState } from 'react';
import { KeyRound, LoaderCircle, LogOut } from 'lucide-react';
import { SupportArt } from '@/neema/art';
import { friendlyError, redeemPartnerInvite } from '@/lib/account';
import { inviteCodeSchema } from '@/lib/form-validation';
import { LanguageSwitch } from '@/i18n/LanguageSwitch';

/**
 * Shown to a signed-in support person who is not linked yet (or whose link ended):
 * enter the code she sent, or look around with sample information meanwhile.
 */
export function PartnerLinkScreen({ name, relationship, notice, onLinked, onExplore, onLogout }: {
  name: string;
  relationship: string;
  /** e.g. "Amina stopped sharing" or a failed saved code. */
  notice?: string;
  onLinked: () => void;
  onExplore: () => void;
  onLogout: () => void;
}) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = inviteCodeSchema.safeParse(code);
    if (!parsed.success || !parsed.data) { setError(parsed.success ? 'Enter the 6-character code she sent you.' : parsed.error.issues[0].message); return; }
    setBusy(true); setError('');
    try { await redeemPartnerInvite(parsed.data, relationship); onLinked(); }
    catch (err) { setError(friendlyError(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen bg-neema-cream font-sans text-neema-ink">
      <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-5 pb-8 pt-3">
        <header className="flex items-center justify-between">
          <button type="button" onClick={onLogout} className="flex min-h-[48px] items-center gap-1.5 rounded-full bg-white px-3 font-semibold text-neema-dark"><LogOut className="h-5 w-5" />{tr("Log out")}</button>
          <LanguageSwitch className="bg-white" />
        </header>
        <span aria-hidden="true" className="neema-float mx-auto mt-6 block h-28 w-28"><SupportArt className="h-full w-full" /></span>
        <h1 className="mt-4 text-center text-3xl font-bold leading-tight">{tr(name ? `Welcome, ${name}` : "Welcome")}</h1>
        <p className="mt-2 text-center text-lg text-neema-muted-strong">{tr("Enter her Neema code to follow her pregnancy and get ways to help each week.")}</p>
        {notice && <p role="status" className="mt-4 rounded-xl bg-neema-ochre-soft px-4 py-3 font-medium text-neema-ochre-ink">{tr(notice)}</p>}

        <form onSubmit={submit} className="mt-6 flex flex-col gap-3 rounded-[28px] bg-white p-5 shadow-neema-card">
          <label htmlFor="partner-code" className="text-[13px] font-semibold">{tr("Her invite code")}</label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-neema-muted" />
            <input id="partner-code" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(''); }} placeholder="K7P4MX"
              autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={9} aria-invalid={!!error} aria-describedby={error ? 'partner-code-error' : 'partner-code-help'}
              className="min-h-[56px] w-full rounded-xl border border-neema-border bg-white pl-11 pr-4 font-mono text-xl uppercase tracking-[0.3em] focus:border-neema-primary focus:outline-none focus:ring-2 focus:ring-neema-primary/30" />
          </div>
          {error
            ? <p id="partner-code-error" role="alert" className="text-sm font-medium text-neema-dark">{tr(error)}</p>
            : <p id="partner-code-help" className="text-sm text-neema-muted-strong">{tr("She creates it in Neema: Profile › Invite a support person.")}</p>}
          <button type="submit" disabled={busy} className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-neema-dark text-lg font-semibold text-neema-cream disabled:opacity-60">
            {busy && <LoaderCircle aria-hidden="true" className="h-5 w-5 motion-safe:animate-spin" />}{tr("Link with her")}
          </button>
        </form>

        <button type="button" onClick={onExplore} className="mt-4 min-h-[52px] rounded-xl border border-neema-border bg-white font-semibold">{tr("Look around with sample information")}</button>
      </div>
    </div>
  );
}

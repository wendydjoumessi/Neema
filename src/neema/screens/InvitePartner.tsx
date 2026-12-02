import { tr } from '@/i18n';
import { useEffect, useState } from 'react';
import { Copy, HeartHandshake, LoaderCircle, Share2, UserRoundCheck } from 'lucide-react';
import { createPartnerInvite, endPartnerLink, friendlyError, loadMyPartnerLink, type PartnerLink } from '@/lib/account';
import { Card, H2 } from '../ui';
import { fmtDate } from '../format';

const REL: Record<string, string> = {
  partner: 'Husband or partner', mother: 'Mother', sister: 'Sister', friend: 'Friend', other: 'Other family',
};

/**
 * Invite one support person, the way Flo for Partners works: she creates a private
 * code and sends it. They sign up with their own account and enter it. She can stop
 * sharing at any time. Guests (no account) are asked to create one first.
 */
export function InvitePartnerCard({ signedIn }: { signedIn: boolean }) {
  const [link, setLink] = useState<PartnerLink | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'busy'>(signedIn ? 'loading' : 'ready');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);

  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    loadMyPartnerLink()
      .then((l) => live && setLink(l))
      .catch(() => live && setError('We couldn’t load your support person. Check your connection.'))
      .finally(() => live && setState('ready'));
    return () => { live = false; };
  }, [signedIn]);

  const act = async (fn: () => Promise<void>) => {
    setError(''); setState('busy');
    try { await fn(); } catch (e) { setError(friendlyError(e)); } finally { setState('ready'); }
  };
  const create = () => act(async () => {
    const r = await createPartnerInvite();
    setLink({ code: r.code, expiresAt: r.expiresAt, linked: false, partnerName: '', relationship: null });
  });
  const stop = () => act(async () => { await endPartnerLink(); setLink(null); setConfirmEnd(false); });

  const message = link ? tr(`Join me on Neema to follow our pregnancy and help me. Download Neema, choose “I’m a support person”, sign up and enter my code: ${link.code}`) : '';
  const share = async () => {
    if (!link) return;
    try {
      if (navigator.share) { await navigator.share({ title: 'Neema', text: message }); return; }
    } catch { /* closed the share sheet */ return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
  };
  const copy = async () => {
    if (!link) return;
    try { await navigator.clipboard.writeText(link.code); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ }
  };

  return (
    <Card className="flex flex-col gap-3 px-5 pb-5 pt-4">
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-neema-lilac text-neema-lilac-ink"><HeartHandshake className="h-6 w-6" /></span>
        <div className="min-w-0">
          <H2>{tr("Invite a support person")}</H2>
          <p className="text-[15px] leading-[22px] text-neema-muted-strong">{tr("Your husband, mother, sister or a friend can follow your pregnancy and learn how to help. They see your week and due date, never your notes or health details.")}</p>
        </div>
      </div>

      {state === 'loading' ? (
        <div role="status" className="flex items-center gap-2 text-neema-muted-strong"><LoaderCircle className="h-5 w-5 motion-safe:animate-spin" />{tr("Loading…")}</div>
      ) : !signedIn ? (
        <p className="rounded-xl bg-neema-cream px-4 py-3 text-[15px] leading-[22px]">{tr("Create an account to invite someone. Guests can’t share.")}</p>
      ) : link?.linked ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3 rounded-2xl bg-neema-success-soft px-4 py-3">
            <UserRoundCheck aria-hidden="true" className="h-6 w-6 flex-none text-neema-success-ink" />
            <div>
              <div className="font-semibold">{tr(`${link.partnerName || 'Your support person'} is linked`)}</div>
              {link.relationship && <div className="text-[15px] text-neema-muted-strong">{tr(REL[link.relationship] ?? 'Other family')}</div>}
            </div>
          </div>
          {confirmEnd ? (
            <div className="flex flex-col gap-2 rounded-2xl bg-neema-primary-soft p-4">
              <p className="font-semibold">{tr("Stop sharing? They will no longer see your pregnancy.")}</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setConfirmEnd(false)} className="min-h-[48px] rounded-xl border border-neema-border bg-white font-semibold">{tr("Keep sharing")}</button>
                <button type="button" disabled={state === 'busy'} onClick={stop} className="min-h-[48px] rounded-xl bg-neema-dark font-semibold text-neema-cream disabled:opacity-60">{tr("Stop sharing")}</button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmEnd(true)} className="min-h-[48px] self-start rounded-xl px-1 font-semibold text-neema-dark hover:underline">{tr("Stop sharing")}</button>
          )}
        </div>
      ) : link ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col items-center gap-1 rounded-2xl bg-neema-cream px-4 py-4 text-center">
            <span className="text-[13px] font-semibold uppercase tracking-[0.08em] text-neema-muted-strong">{tr("Your code")}</span>
            <span aria-label={tr(`Your code: ${link.code.split('').join(' ')}`)} className="font-mono text-[32px] font-bold tracking-[0.3em] text-neema-dark">{link.code}</span>
            <span className="text-sm text-neema-muted-strong">{tr(`Works until ${fmtDate(link.expiresAt)}. Only share it with someone you trust.`)}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={share} className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-neema-dark px-3 font-semibold text-neema-cream"><Share2 className="h-5 w-5" />{tr("Send the code")}</button>
            <button type="button" onClick={copy} className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-neema-border bg-white px-3 font-semibold"><Copy className="h-5 w-5" />{tr(copied ? 'Copied' : 'Copy code')}</button>
          </div>
          <button type="button" disabled={state === 'busy'} onClick={create} className="min-h-[44px] self-start px-1 text-[15px] font-semibold text-neema-dark hover:underline">{tr("Make a new code")}</button>
        </div>
      ) : (
        <button type="button" disabled={state === 'busy'} onClick={create}
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-neema-dark px-4 font-semibold text-neema-cream disabled:opacity-60">
          {state === 'busy' && <LoaderCircle aria-hidden="true" className="h-5 w-5 motion-safe:animate-spin" />}{tr("Create my invite code")}
        </button>
      )}
      {error && <p role="alert" className="rounded-xl bg-neema-primary-soft px-3 py-2.5 text-[15px] font-medium text-neema-dark">{tr(error)}</p>}
    </Card>
  );
}

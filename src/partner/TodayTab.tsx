import { dfOpts, tr } from '@/i18n';
import { AlertTriangle, ArrowRight, Check, Heart, Info, Lightbulb, MessageCircle, Phone, Ruler } from 'lucide-react';
import { differenceInDays, format } from 'date-fns';
import { cn } from '@/lib/utils';
import type { PregnancyData } from '@/types/pregnancy';
import { weeklyData } from '@/data/pregnancyData';
import { babySizeFor } from '@/neema/data';
import { Card, CheckBox, H2 } from '@/neema/ui';
import { DAILY_HELP, SAY_THIS } from './content';
import { today, type usePartnerPlan } from './usePartnerPlan';

export const trimesterOf = (week: number): 1 | 2 | 3 => (week <= 13 ? 1 : week <= 27 ? 2 : 3);

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/** Support person's home: where she is, one way to help today, this week's tasks, quick actions. */
export function TodayTab({ pregnancy, name, motherName, planState, onOpen }: {
  pregnancy: PregnancyData;
  name: string;
  motherName: string;
  planState: ReturnType<typeof usePartnerPlan>;
  onOpen: (tab: 'week' | 'ready', anchor?: string) => void;
}) {
  const { plan, update, tasks, toggleTask } = planState;
  const week = Math.max(1, Math.min(40, pregnancy.currentWeek));
  const tri = trimesterOf(week);
  const daysToGo = Math.max(0, differenceInDays(pregnancy.dueDate, new Date()));
  const progress = Math.min(100, Math.round((week / 40) * 100));
  const size = babySizeFor(week);
  let stage = weeklyData[0];
  for (const w of weeklyData) if (w.week <= week) stage = w;
  const help = DAILY_HELP[new Date().getDay() % DAILY_HELP.length];
  const helped = plan.helpedOn === today();
  const isSample = pregnancy.id === 'demo';
  // The next two tasks not done yet, earliest first.
  const thisWeek = tasks.filter((t) => !plan.done[t.id]).slice(0, 2);
  const message = encodeURIComponent(tr('Thinking of you and our baby today. Tell me what I can do to help.'));

  return (
    <div className="flex flex-col gap-4 bg-neema-cream p-4 pb-8 font-sans text-neema-ink [&>*]:shrink-0">
      <div className="neema-rise flex flex-col gap-2">
        <h1 className="text-[26px] font-bold leading-8">{tr(name ? `${greeting()}, ${name}` : greeting())}</h1>
        {motherName && (
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-neema-lilac px-3 py-1 text-[15px] font-semibold text-neema-lilac-ink">
            <Heart aria-hidden="true" className="h-4 w-4" />{tr(`Supporting ${motherName}`)}
          </span>
        )}
      </div>

      {isSample && (
        <div role="status" className="flex items-start gap-2.5 rounded-2xl bg-neema-lilac px-4 py-3 text-[15px] leading-[22px]">
          <Info aria-hidden="true" className="mt-0.5 h-5 w-5 flex-none text-neema-lilac-ink" />
          <span>{tr(motherName ? `${motherName} isn’t sharing a pregnancy with you right now, so you’re seeing sample information.` : 'You’re seeing sample information. When the mother invites you, Neema will show her pregnancy and the updates she chooses to share.')}</span>
        </div>
      )}

      <section aria-label={tr('Her pregnancy')} className="neema-rise relative overflow-hidden rounded-[24px] bg-neema-dark p-5 text-white shadow-neema-hero">
        <div aria-hidden="true" className="absolute -right-12 -top-14 h-40 w-40 rounded-full bg-neema-primary" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[13px] font-bold uppercase tracking-[0.08em]">{tr(`Week ${week} of 40`)}</span>
            <span className="text-[28px] font-bold leading-9">{tr(`${daysToGo} days to go`)}</span>
            <span>{tr(`Due ${format(pregnancy.dueDate, 'd MMMM yyyy', dfOpts())}`)}</span>
          </div>
          <span className="flex h-[72px] w-[72px] flex-none flex-col items-center justify-center rounded-full bg-white text-center text-neema-dark">
            <Ruler aria-hidden="true" className="h-5 w-5" />
            <span className="px-1.5 text-[11px] font-semibold leading-[13px]">{tr(size.size)}</span>
          </span>
        </div>
        <div className="relative mt-4 h-2.5 overflow-hidden rounded-full bg-white/30" role="img" aria-label={tr(`${progress} percent of pregnancy completed`)}>
          <div className="h-full rounded-full bg-white" style={{ width: `${progress}%` }} />
        </div>
        <p className="relative mt-2 text-[15px]">{tr(`Baby is about the size of ${size.size}`)}</p>
      </section>

      <section aria-label={tr('Today’s way to help')} className={cn('flex items-center gap-3 rounded-[24px] p-4 transition-colors duration-200', helped ? 'bg-neema-success-soft' : 'bg-neema-ochre-soft')}>
        <span aria-hidden="true" className={cn('flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-white', helped ? 'text-neema-success-ink' : 'text-neema-ochre-ink')}>
          {helped ? <Check className="h-6 w-6" /> : <Lightbulb className="h-6 w-6" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className={cn('text-[13px] font-bold uppercase tracking-[0.08em]', helped ? 'text-neema-success-ink' : 'text-neema-ochre-ink')}>{tr(helped ? 'Done today. Thank you!' : 'Today’s way to help')}</div>
          <p className="font-semibold">{tr(help)}</p>
        </div>
        <button type="button" aria-pressed={helped} onClick={() => update({ helpedOn: helped ? '' : today() })}
          className={cn('min-h-[44px] flex-none rounded-full px-4 text-[15px] font-semibold', helped ? 'bg-white text-neema-success-ink' : 'bg-white text-neema-ink')}>
          {tr(helped ? 'Undo' : 'Done')}
        </button>
      </section>

      <Card className="flex flex-col px-5 py-4">
        <div className="mb-1 flex items-baseline justify-between gap-2">
          <H2>{tr('Next on your plan')}</H2>
          <button type="button" onClick={() => onOpen('ready')} className="flex min-h-[44px] flex-none items-center gap-1 whitespace-nowrap text-[15px] font-semibold text-neema-dark">{tr('See full plan')}<ArrowRight aria-hidden="true" className="h-4 w-4" /></button>
        </div>
        {thisWeek.length === 0 ? (
          <p className="py-2 text-neema-success-ink">{tr(tasks.length ? 'Everything on your plan is done. Well done!' : 'Your plan is empty. Add steps in Be ready.')}</p>
        ) : thisWeek.map((t) => (
          <button key={t.id} type="button" aria-pressed={!!plan.done[t.id]} onClick={() => toggleTask(t.id)} className="flex min-h-[60px] items-center gap-3 border-b border-neema-line py-2 text-left last:border-0">
            <CheckBox on={!!plan.done[t.id]} />
            <span className="flex-1 font-semibold">{tr(t.title)}</span>
            <span className={cn('flex-none rounded-full px-2.5 py-1 text-[13px] font-semibold', t.week <= week ? 'bg-neema-primary-soft text-neema-dark' : 'bg-neema-cream text-neema-muted-strong')}>{tr(`Week ${t.week}`)}</span>
          </button>
        ))}
      </Card>

      <Card className="flex flex-col gap-3">
        <H2>{tr('How she may feel')}</H2>
        <ul className="flex flex-col gap-2">
          {stage.motherChanges.map((c) => <li key={c} className="flex items-start gap-2.5"><span aria-hidden="true" className="mt-2.5 h-2 w-2 flex-none rounded-full bg-neema-primary" />{tr(c)}</li>)}
        </ul>
        <p className="rounded-xl bg-neema-lilac px-3.5 py-3 text-[15px] leading-[22px] text-neema-lilac-ink"><span className="font-semibold">{tr('Try saying:')}</span> {tr(SAY_THIS[tri])}</p>
      </Card>

      <section aria-label={tr('Quick actions')} className="grid grid-cols-3 gap-2.5">
        {[
          { label: 'Message her', Icon: MessageCircle, tone: 'bg-neema-primary-soft text-neema-dark', href: `sms:?body=${message}` },
          { label: 'Danger signs', Icon: AlertTriangle, tone: 'bg-neema-ochre-soft text-neema-ochre-ink', onClick: () => onOpen('ready', 'go-now') },
          { label: 'Call 119', Icon: Phone, tone: 'bg-neema-sos-soft text-neema-sos', href: 'tel:119' },
        ].map(({ label, Icon, tone, href, onClick }) => {
          const inner = (
            <>
              <span aria-hidden="true" className={cn('flex h-11 w-11 items-center justify-center rounded-full', tone)}><Icon className="h-5 w-5" /></span>
              <span className="text-[15px] font-semibold leading-5">{tr(label)}</span>
            </>
          );
          const cls = 'flex min-h-[104px] flex-col items-center justify-center gap-2 rounded-[20px] bg-white p-2 text-center shadow-neema-card transition-transform duration-150 active:scale-[0.97]';
          return href
            ? <a key={label} href={href} className={cls}>{inner}</a>
            : <button key={label} type="button" onClick={onClick} className={cls}>{inner}</button>;
        })}
      </section>
    </div>
  );
}

import { tr } from '@/i18n';
import { useEffect, useRef, useState } from 'react';
import { Baby, ChevronLeft, ChevronRight, HandHeart, Ruler, Soup, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PregnancyData } from '@/types/pregnancy';
import { weeklyData } from '@/data/pregnancyData';
import { babySizeFor, milestoneFor, STAGES } from '@/neema/data';
import { Card, H2, Pill, Segmented } from '@/neema/ui';
import { HELP_BY_TRIMESTER } from './content';
import { trimesterOf } from './TodayTab';

type Section = 'help' | 'baby' | 'her';

function stageFor(week: number) {
  let best = weeklyData[0];
  for (const w of weeklyData) if (w.week <= week) best = w;
  return best;
}

/** Week by week for the support person: how to help, the baby, and what is changing for her. */
export function WeekTab({ pregnancy }: { pregnancy: PregnancyData }) {
  const current = Math.min(40, Math.max(1, pregnancy.currentWeek));
  const [week, setWeek] = useState(current);
  const [section, setSection] = useState<Section>('help');
  const stripRef = useRef<HTMLDivElement>(null);
  const stage = stageFor(week);
  const size = babySizeFor(week);
  const tri = trimesterOf(week);
  const food = STAGES[`t${tri}` as 't1' | 't2' | 't3'];
  const when = week === current ? 'This week' : week < current ? 'Earlier week' : 'Coming up';

  useEffect(() => {
    stripRef.current?.querySelector<HTMLElement>(`[data-week="${week}"]`)?.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [week]);

  return (
    <div className="flex flex-col gap-4 bg-neema-cream p-4 pb-8 font-sans text-neema-ink [&>*]:shrink-0">
      <div>
        <h1 className="text-[26px] font-bold leading-8">{tr('Week by week')}</h1>
        <p className="mt-1 text-neema-muted-strong">{tr('What is happening, and how you can help.')}</p>
      </div>

      <Card className="flex flex-col gap-4 p-4">
        <div className="flex items-center justify-between gap-2">
          <button type="button" aria-label={tr('Previous week')} disabled={week <= 1} onClick={() => setWeek(week - 1)} className="flex h-12 w-12 items-center justify-center rounded-full bg-neema-cream disabled:opacity-40"><ChevronLeft className="h-6 w-6" /></button>
          <div className="text-center">
            <Pill className="bg-neema-primary-soft text-neema-dark">{tr(`Trimester ${tri}`)}</Pill>
            <div className="mt-1 text-[32px] font-bold leading-10">{tr(`Week ${week}`)}</div>
            <div className="text-[15px] text-neema-muted-strong">{tr(when)}</div>
          </div>
          <button type="button" aria-label={tr('Next week')} disabled={week >= 40} onClick={() => setWeek(week + 1)} className="flex h-12 w-12 items-center justify-center rounded-full bg-neema-cream disabled:opacity-40"><ChevronRight className="h-6 w-6" /></button>
        </div>
        <div ref={stripRef} role="tablist" aria-label={tr('Choose a week')} className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          {Array.from({ length: 40 }, (_, i) => i + 1).map((w) => (
            <button key={w} type="button" role="tab" data-week={w} aria-selected={w === week} aria-label={tr(`Week ${w}`)} onClick={() => setWeek(w)}
              className={cn('h-12 w-12 flex-none rounded-xl text-[15px] font-semibold transition-colors duration-150',
                w === week ? 'bg-neema-dark text-white' : w === current ? 'border-2 border-neema-primary bg-white' : w < current ? 'bg-neema-primary-soft' : 'bg-neema-cream')}>
              {w}
            </button>
          ))}
        </div>
      </Card>

      <Segmented label="Topic" value={section} onChange={setSection}
        options={[{ id: 'help', label: 'How to help' }, { id: 'baby', label: 'Baby' }, { id: 'her', label: 'Her body' }]} />

      <section key={`${section}-${week}`} className="neema-fade flex flex-col gap-4">
        {section === 'help' && (
          <>
            <Card className="flex flex-col gap-3">
              <H2 className="flex items-center gap-2"><HandHeart aria-hidden="true" className="h-5 w-5 text-neema-primary" />{tr('How you can help this week')}</H2>
              <ol className="flex flex-col gap-2.5">
                {HELP_BY_TRIMESTER[tri].map((item, i) => (
                  <li key={item} className="flex items-start gap-3">
                    <span aria-hidden="true" className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-neema-primary-soft text-[13px] font-bold text-neema-dark">{i + 1}</span>
                    <span>{tr(item)}</span>
                  </li>
                ))}
              </ol>
            </Card>
            <Card className="flex flex-col gap-3">
              <H2 className="flex items-center gap-2"><Soup aria-hidden="true" className="h-5 w-5 text-neema-ochre-ink" />{tr('Food to cook for her')}</H2>
              <div className="flex flex-wrap gap-1.5">{food.nutrients.map((n) => <Pill key={n} className="bg-neema-ochre-soft text-neema-ochre-ink">{tr(n)}</Pill>)}</div>
              <ul className="flex flex-col gap-2">{food.meals.map((m) => <li key={m} className="rounded-xl bg-neema-cream px-3.5 py-2.5">{tr(m)}</li>)}</ul>
              <p className="text-[15px] leading-[22px] text-neema-muted-strong">{tr(food.extra)}</p>
            </Card>
          </>
        )}

        {section === 'baby' && (
          <>
            <section className="flex items-center gap-4 rounded-[24px] bg-neema-dark p-5 text-white shadow-neema-hero">
              <span aria-hidden="true" className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-white text-neema-dark"><Ruler className="h-7 w-7" /></span>
              <div>
                <div className="text-[13px] font-bold uppercase tracking-[0.08em]">{tr('Baby is about the size of')}</div>
                <div className="text-2xl font-bold leading-8">{tr(size.size)}</div>
                <div>{tr('Around ')}{tr(size.length)}{tr(size.weight ? ` and ${size.weight}` : '')}</div>
              </div>
            </section>
            <Card className="flex flex-col gap-3">
              <H2 className="flex items-center gap-2"><Baby aria-hidden="true" className="h-5 w-5 text-neema-primary" />{tr('Baby’s development')}</H2>
              <p className="rounded-xl bg-neema-ochre-soft px-3.5 py-2.5 font-medium text-neema-ochre-ink">{tr(milestoneFor(week))}</p>
              <ul className="flex flex-col gap-2">{stage.babyDevelopment.map((item) => <li key={item} className="flex items-start gap-2.5"><span aria-hidden="true" className="mt-2.5 h-2 w-2 flex-none rounded-full bg-neema-primary" />{tr(item)}</li>)}</ul>
            </Card>
          </>
        )}

        {section === 'her' && (
          <Card className="flex flex-col gap-3">
            <H2 className="flex items-center gap-2"><Sparkles aria-hidden="true" className="h-5 w-5 text-neema-lilac-ink" />{tr('What is changing for her')}</H2>
            <ul className="flex flex-col gap-2">{stage.motherChanges.map((c) => <li key={c} className="flex items-start gap-2.5"><span aria-hidden="true" className="mt-2.5 h-2 w-2 flex-none rounded-full bg-neema-lilac-ink" />{tr(c)}</li>)}</ul>
            <p className="rounded-xl bg-neema-lilac px-3.5 py-3 text-[15px] leading-[22px] text-neema-lilac-ink">{tr(food.problem)}</p>
          </Card>
        )}
      </section>
    </div>
  );
}

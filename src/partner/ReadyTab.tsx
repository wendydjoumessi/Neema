import { tr } from '@/i18n';
import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Briefcase, Car, Check, ChevronDown, Pencil, Phone, PiggyBank, Timer } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PregnancyData } from '@/types/pregnancy';
import { CheckBox, Card, H2 } from '@/neema/ui';
import { ContractionTimer } from '@/components/screens/ChecklistScreen';
import { GO_NOW_PARTNER as GO_NOW, GO_WHEN_PARTNER as GO_WHEN } from './content';
import type { BagItem, PlanTask, Removed, usePartnerPlan } from './usePartnerPlan';
import { AddItem, EditRow, UndoBar } from './ListEditor';

type Tool = 'transport' | 'savings' | 'bag' | 'timer';

const toNumber = (v: string) => Number(v.replace(/[^\d]/g, '')) || 0;
const fcfa = (n: number) => `${n.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ')} FCFA`;

function Ring({ value, total }: { value: number; total: number }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const pct = total ? value / total : 0;
  return (
    <div className="relative h-[76px] w-[76px] flex-none" role="img" aria-label={tr(`${value} of ${total} ready`)}>
      <svg viewBox="0 0 76 76" className="h-full w-full -rotate-90">
        <circle cx="38" cy="38" r={r} fill="none" stroke="#FBE9E3" strokeWidth="8" />
        <circle cx="38" cy="38" r={r} fill="none" stroke="#D95D39" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none" />
      </svg>
      <span aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-xl font-bold">{value}/{total}</span>
      </span>
    </div>
  );
}

/** "Edit" / "Done" switch for a list. */
function EditToggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cn('flex min-h-[44px] flex-none items-center gap-1.5 rounded-full px-3.5 text-[15px] font-semibold transition-colors',
        on ? 'bg-neema-dark text-white' : 'bg-neema-primary-soft text-neema-dark')}>
      {on ? <Check aria-hidden="true" className="h-4 w-4" /> : <Pencil aria-hidden="true" className="h-4 w-4" />}
      <span className="sr-only">{tr(label)}: </span>{tr(on ? 'Done' : 'Edit')}
    </button>
  );
}

/** Be ready for the birth: the support person's plan, practical tools, and when to go now. */
export function ReadyTab({ pregnancy, planState, anchor }: {
  pregnancy: PregnancyData;
  planState: ReturnType<typeof usePartnerPlan>;
  /** Element id to scroll to when opened, e.g. "go-now". */
  anchor?: string;
}) {
  const { plan, update, tasks, bagItems, toggleTask, addTask, editTask, deleteTask, restoreTask, toggleBag, addBagItem, editBagItem, deleteBagItem, restoreBagItem } = planState;
  const [open, setOpen] = useState<Tool | null>(null);
  const [editPlan, setEditPlan] = useState(false);
  const [editBag, setEditBag] = useState(false);
  const [undoTask, setUndoTask] = useState<Removed<PlanTask> | null>(null);
  const [undoBag, setUndoBag] = useState<Removed<BagItem> | null>(null);
  const week = Math.max(1, Math.min(40, pregnancy.currentWeek));
  const doneCount = tasks.filter((t) => plan.done[t.id]).length;
  const saved = toNumber(plan.saved);
  const goal = toNumber(plan.goal);
  const packed = bagItems.filter((i) => plan.bag[i.id]).length;
  const clearUndoTask = useCallback(() => setUndoTask(null), []);
  const clearUndoBag = useCallback(() => setUndoBag(null), []);

  useEffect(() => {
    if (anchor) document.getElementById(anchor)?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  }, [anchor]);

  const groups = [
    { label: 'Now', tasks: tasks.filter((t) => t.week <= week) },
    { label: 'Coming up', tasks: tasks.filter((t) => t.week > week && t.week <= week + 8) },
    { label: 'Later', tasks: tasks.filter((t) => t.week > week + 8) },
  ].filter((g) => g.tasks.length);

  const tools: { id: Tool; label: string; sub: string; Icon: typeof Car; tone: string }[] = [
    { id: 'transport', label: 'Transport plan', sub: plan.driver ? plan.driver : 'Who drives at night?', Icon: Car, tone: 'bg-neema-primary-soft text-neema-dark' },
    { id: 'savings', label: 'Birth savings', sub: goal ? `${fcfa(saved)} of ${fcfa(goal)}` : fcfa(saved), Icon: PiggyBank, tone: 'bg-neema-success-soft text-neema-success-ink' },
    { id: 'bag', label: 'Hospital bag', sub: `${packed} of ${bagItems.length} packed`, Icon: Briefcase, tone: 'bg-neema-ochre-soft text-neema-ochre-ink' },
    { id: 'timer', label: 'Contraction timer', sub: 'For when labour starts', Icon: Timer, tone: 'bg-neema-lilac text-neema-lilac-ink' },
  ];
  const inputCls = 'min-h-[52px] w-full rounded-xl border border-neema-border bg-white px-4 text-base focus:border-neema-primary focus:outline-none focus:ring-2 focus:ring-neema-primary/30';

  return (
    <div className="flex flex-col gap-4 bg-neema-cream p-4 pb-8 font-sans text-neema-ink [&>*]:shrink-0">
      <div>
        <h1 className="text-[26px] font-bold leading-8">{tr('Be ready for the birth')}</h1>
        <p className="mt-1 text-neema-muted-strong">{tr('Your plan, step by step. Tick each one when it’s done.')}</p>
      </div>

      <Card className="flex flex-col gap-1 px-5 py-4">
        <div className="mb-2 flex items-center gap-4">
          <Ring value={doneCount} total={tasks.length} />
          <div className="min-w-0 flex-1">
            <H2>{tr(`${doneCount} of ${tasks.length} ready`)}</H2>
            <p className="text-[15px] text-neema-muted-strong">{tr(tasks.length === 0 ? 'Add the steps you want to plan.' : doneCount === tasks.length ? 'You are ready. Well done!' : 'Do the “Now” steps first.')}</p>
          </div>
          <EditToggle on={editPlan} onClick={() => setEditPlan(!editPlan)} label="Edit plan" />
        </div>
        {editPlan ? (
          <ul aria-label={tr('Edit plan')} className="flex flex-col">
            {tasks.map((t) => (
              <EditRow key={t.id} text={t.title} week={t.week} withWeek formLabel="Step"
                onSave={(text, w) => editTask(t.id, text, w)}
                onDelete={() => setUndoTask(deleteTask(t.id))} />
            ))}
          </ul>
        ) : groups.map((g) => (
          <div key={g.label} className="flex flex-col">
            <div className="mt-2 flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.08em] text-neema-dark">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-neema-primary" />{tr(g.label)}
            </div>
            {g.tasks.map((t) => (
              <button key={t.id} type="button" aria-pressed={!!plan.done[t.id]} onClick={() => toggleTask(t.id)} className="ml-[3px] flex min-h-[56px] items-center gap-3 border-l-2 border-neema-line py-1.5 pl-4 text-left">
                <CheckBox on={!!plan.done[t.id]} />
                <span className={cn('min-w-0 flex-1 break-words font-semibold', plan.done[t.id] && 'text-neema-muted line-through')}>{tr(t.title)}</span>
                <span className="flex-none rounded-full bg-neema-cream px-2.5 py-1 text-[13px] font-semibold text-neema-muted-strong">{tr(`Week ${t.week}`)}</span>
              </button>
            ))}
          </div>
        ))}
        {undoTask && <UndoBar text={tr(undoTask.item.title)} onUndo={() => { restoreTask(undoTask); setUndoTask(null); }} onClose={clearUndoTask} />}
        <AddItem addLabel="Add a step" formLabel="Step" withWeek defaultWeek={Math.min(42, week + 1)} onAdd={(text, w) => addTask(text, w)} />
      </Card>

      <section aria-label={tr('Tools')} className="grid grid-cols-2 gap-2.5">
        {tools.map(({ id, label, sub, Icon, tone }) => (
          <button key={id} type="button" aria-expanded={open === id} aria-controls={`tool-${id}`} onClick={() => setOpen(open === id ? null : id)}
            className={cn('flex min-h-[112px] flex-col items-start gap-2 rounded-[20px] bg-white p-3.5 text-left shadow-neema-card transition-[box-shadow,transform] duration-150 active:scale-[0.98]', open === id && 'ring-2 ring-neema-primary')}>
            <span className="flex w-full items-start justify-between">
              <span aria-hidden="true" className={cn('flex h-10 w-10 items-center justify-center rounded-xl', tone)}><Icon className="h-5 w-5" /></span>
              <ChevronDown aria-hidden="true" className={cn('h-5 w-5 text-neema-muted transition-transform duration-200', open === id && 'rotate-180')} />
            </span>
            <span className="font-semibold leading-5">{tr(label)}</span>
            <span className="text-[13px] leading-[18px] text-neema-muted-strong">{tr(sub)}</span>
          </button>
        ))}
      </section>

      {open && (
        <div id={`tool-${open}`} className="neema-rise">
          {open === 'transport' && (
            <Card className="flex flex-col gap-3">
              <H2>{tr('Transport plan')}</H2>
              <p className="text-[15px] leading-[22px] text-neema-muted-strong">{tr('Labour often starts at night. Agree now who will drive, and keep money for the taxi or moto.')}</p>
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold">{tr('Driver’s name')}
                <input className={inputCls} value={plan.driver} onChange={(e) => update({ driver: e.target.value.slice(0, 60) })} placeholder={tr('e.g. Uncle Joseph')} />
              </label>
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold">{tr('Driver’s phone')}
                <input className={inputCls} type="tel" inputMode="tel" value={plan.driverPhone} onChange={(e) => update({ driverPhone: e.target.value.slice(0, 20) })} placeholder="6 77 12 34 56" />
              </label>
              {plan.driverPhone && (
                <a href={`tel:${plan.driverPhone.replace(/\s+/g, '')}`} className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-neema-dark font-semibold text-white"><Phone className="h-5 w-5" />{tr(plan.driver ? `Call ${plan.driver}` : 'Call the driver')}</a>
              )}
            </Card>
          )}
          {open === 'savings' && (
            <Card className="flex flex-col gap-3">
              <H2>{tr('Birth savings')}</H2>
              <p className="text-[15px] leading-[22px] text-neema-muted-strong">{tr('Put a little aside each week for the birth, the mama kit and transport.')}</p>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">{tr('Saved (FCFA)')}
                  <input className={inputCls} inputMode="numeric" value={plan.saved} onChange={(e) => update({ saved: e.target.value.replace(/[^\d]/g, '').slice(0, 9) })} placeholder="0" />
                </label>
                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">{tr('Goal (FCFA)')}
                  <input className={inputCls} inputMode="numeric" value={plan.goal} onChange={(e) => update({ goal: e.target.value.replace(/[^\d]/g, '').slice(0, 9) })} placeholder="50000" />
                </label>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-neema-success-soft" role="img" aria-label={tr(`${fcfa(saved)} of ${fcfa(goal)}`)}>
                <div className="h-full rounded-full bg-neema-success transition-[width] duration-500" style={{ width: `${goal ? Math.min(100, (saved / goal) * 100) : 0}%` }} />
              </div>
            </Card>
          )}
          {open === 'bag' && (
            <Card className="flex flex-col px-5 py-4">
              <div className="mb-1 flex items-center justify-between gap-2">
                <H2>{tr('Hospital bag')}</H2>
                <EditToggle on={editBag} onClick={() => setEditBag(!editBag)} label="Edit list" />
              </div>
              {editBag ? (
                <ul aria-label={tr('Edit list')} className="flex flex-col">
                  {bagItems.map((i) => (
                    <EditRow key={i.id} text={i.name} withWeek={false} formLabel="Item"
                      onSave={(text) => editBagItem(i.id, text)}
                      onDelete={() => setUndoBag(deleteBagItem(i.id))} />
                  ))}
                </ul>
              ) : bagItems.map((i) => (
                <button key={i.id} type="button" aria-pressed={!!plan.bag[i.id]} onClick={() => toggleBag(i.id)} className="flex min-h-[52px] items-center gap-3 border-b border-neema-line py-1.5 text-left last:border-0">
                  <CheckBox on={!!plan.bag[i.id]} />
                  <span className={cn('min-w-0 flex-1 break-words', plan.bag[i.id] && 'text-neema-muted line-through')}>{tr(i.name)}</span>
                </button>
              ))}
              {bagItems.length === 0 && <p className="py-2 text-neema-muted-strong">{tr('Your list is empty. Add the first item.')}</p>}
              {undoBag && <div className="mt-2"><UndoBar text={tr(undoBag.item.name)} onUndo={() => { restoreBagItem(undoBag); setUndoBag(null); }} onClose={clearUndoBag} /></div>}
              <AddItem addLabel="Add an item" formLabel="Item" withWeek={false} onAdd={(text) => addBagItem(text)} />
            </Card>
          )}
          {open === 'timer' && <ContractionTimer />}
        </div>
      )}

      <section id="go-now" aria-labelledby="go-now-title" className="flex scroll-mt-4 flex-col gap-3 rounded-[24px] border border-neema-sos/20 bg-neema-sos-soft p-5">
        <h2 id="go-now-title" className="flex items-center gap-2 text-lg font-bold text-neema-sos"><AlertTriangle aria-hidden="true" className="h-5 w-5" />{tr('Go to the maternity unit now if…')}</h2>
        <ul className="flex flex-col gap-2">{GO_NOW.map((s) => <li key={s} className="flex items-start gap-2.5"><span aria-hidden="true" className="mt-2.5 h-2 w-2 flex-none rounded-full bg-neema-sos" />{tr(s)}</li>)}</ul>
        <a href="tel:119" className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-neema-sos font-semibold text-white"><Phone className="h-5 w-5" />{tr('Call 119 for an ambulance')}</a>
      </section>

      <Card className="flex flex-col gap-2">
        <H2>{tr('When labour starts')}</H2>
        <ul className="flex flex-col gap-2">{GO_WHEN.map((s) => <li key={s} className="flex items-start gap-2.5"><span aria-hidden="true" className="mt-2.5 h-2 w-2 flex-none rounded-full bg-neema-primary" />{tr(s)}</li>)}</ul>
        <p className="text-[13px] leading-[18px] text-neema-muted-strong">{tr('Educational guidance only. Her midwife may give different advice — follow hers.')}</p>
      </Card>
    </div>
  );
}

import { tr } from '@/i18n';
import { useEffect, useId, useRef, useState } from 'react';
import { Check, Pencil, Plus, Trash2, Undo2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TITLE_MAX } from './usePartnerPlan';

const inputCls = 'min-h-[52px] w-full rounded-xl border border-neema-border bg-white px-4 text-base focus:border-neema-primary focus:outline-none focus:ring-2 focus:ring-neema-primary/30';

/** Form to add or edit one item: its text, and (for plan steps) the week to do it by. */
export function ItemForm({ initial = '', initialWeek, withWeek, label, submitLabel, onSave, onCancel }: {
  initial?: string;
  initialWeek?: number;
  withWeek: boolean;
  /** Label for the text box, e.g. "Step" or "Item". */
  label: string;
  submitLabel: string;
  onSave: (text: string, week: number) => void;
  onCancel: () => void;
}) {
  const id = useId();
  const [text, setText] = useState(initial);
  const [week, setWeek] = useState(String(initialWeek ?? 20));
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) { setError('Write something first.'); inputRef.current?.focus(); return; }
    const w = Number(week);
    if (withWeek && (!Number.isInteger(w) || w < 1 || w > 42)) { setError('Choose a week from 1 to 42.'); return; }
    onSave(text, w);
  };

  return (
    <form onSubmit={submit} onKeyDown={(e) => { if (e.key === 'Escape') onCancel(); }} className="neema-rise flex flex-col gap-2.5 rounded-2xl bg-neema-cream p-3.5">
      <div className={cn('grid gap-2.5', withWeek && 'grid-cols-[1fr_104px] items-end')}>
        <label htmlFor={`${id}-text`} className="flex flex-col gap-1.5 text-[13px] font-semibold">{tr(label)}
          <input ref={inputRef} id={`${id}-text`} className={inputCls} value={text} maxLength={TITLE_MAX} aria-invalid={!!error && !text.trim()}
            onChange={(e) => { setText(e.target.value); setError(''); }} />
        </label>
        {withWeek && (
          <label htmlFor={`${id}-week`} className="flex flex-col gap-1.5 text-[13px] font-semibold">{tr('By week')}
            <input id={`${id}-week`} className={inputCls} type="number" inputMode="numeric" min={1} max={42} value={week}
              onChange={(e) => { setWeek(e.target.value); setError(''); }} />
          </label>
        )}
      </div>
      {error && <p role="alert" className="text-sm font-medium text-neema-dark">{tr(error)}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onCancel} className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-neema-border bg-white font-semibold"><X aria-hidden="true" className="h-5 w-5" />{tr('Cancel')}</button>
        <button type="submit" className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-neema-dark font-semibold text-white"><Check aria-hidden="true" className="h-5 w-5" />{tr(submitLabel)}</button>
      </div>
    </form>
  );
}

/** One row while editing a list: its text, an Edit button and a Delete button. */
export function EditRow({ text, week, withWeek, formLabel, onSave, onDelete }: {
  text: string;
  week?: number;
  withWeek: boolean;
  formLabel: string;
  onSave: (text: string, week: number) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <li className="py-1.5">
        <ItemForm initial={tr(text)} initialWeek={week} withWeek={withWeek} label={formLabel} submitLabel="Save"
          onSave={(t, w) => { onSave(t, w); setEditing(false); }} onCancel={() => setEditing(false)} />
      </li>
    );
  }
  return (
    <li className="flex min-h-[60px] items-center gap-2 border-b border-neema-line py-1.5 last:border-0">
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <span className="break-words font-semibold">{tr(text)}</span>
        {withWeek && week !== undefined && <span className="rounded-full bg-neema-cream px-2.5 py-0.5 text-[13px] font-semibold text-neema-muted-strong">{tr(`Week ${week}`)}</span>}
      </span>
      <button type="button" onClick={() => setEditing(true)} aria-label={tr(`Edit “${text}”`)} className="flex h-11 w-11 flex-none items-center justify-center rounded-full text-neema-dark hover:bg-neema-primary-soft"><Pencil className="h-5 w-5" /></button>
      <button type="button" onClick={onDelete} aria-label={tr(`Delete “${text}”`)} className="flex h-11 w-11 flex-none items-center justify-center rounded-full text-neema-sos hover:bg-neema-sos-soft"><Trash2 className="h-5 w-5" /></button>
    </li>
  );
}

/** "+ Add a step" button that opens the add form in place. */
export function AddItem({ addLabel, formLabel, withWeek, defaultWeek, onAdd }: {
  addLabel: string;
  formLabel: string;
  withWeek: boolean;
  defaultWeek?: number;
  onAdd: (text: string, week: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState('');
  if (open) {
    return (
      <ItemForm withWeek={withWeek} initialWeek={defaultWeek} label={formLabel} submitLabel="Add"
        onSave={(t, w) => { onAdd(t, w); setAdded(t.trim()); setOpen(false); }} onCancel={() => setOpen(false)} />
    );
  }
  return (
    <>
      <button type="button" onClick={() => { setOpen(true); setAdded(''); }}
        className="mt-1 flex min-h-[52px] items-center justify-center gap-2 rounded-xl border-2 border-dashed border-neema-primary/40 font-semibold text-neema-dark transition-colors hover:bg-neema-primary-soft">
        <Plus aria-hidden="true" className="h-5 w-5" />{tr(addLabel)}
      </button>
      <span role="status" className="sr-only">{added ? tr(`Added “${added}”`) : ''}</span>
    </>
  );
}

/** Short message after deleting, with Undo. Disappears after a few seconds. */
export function UndoBar({ text, onUndo, onClose }: { text: string; onUndo: () => void; onClose: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onClose, 7000);
    return () => window.clearTimeout(t);
  }, [text, onClose]);
  return (
    <div role="status" className="neema-rise flex items-center gap-3 rounded-2xl bg-neema-ink px-4 py-2.5 text-white">
      <span className="min-w-0 flex-1 text-[15px]">{tr(`Deleted “${text}”`)}</span>
      <button type="button" onClick={onUndo} className="flex min-h-[44px] flex-none items-center gap-1.5 rounded-full px-3 font-semibold text-neema-ochre hover:bg-white/10">
        <Undo2 aria-hidden="true" className="h-5 w-5" />{tr('Undo')}
      </button>
    </div>
  );
}

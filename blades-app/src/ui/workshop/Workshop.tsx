import { useState } from 'react';
import { t } from '../../i18n';
import type { WorkItem } from '../../model';
import { bookName } from '../../store/content';
import { addCustomItem, removeItem, setItemName, setLoad, setQty, toggleOpen } from '../../store/gearActions';
import { addProject, addProjectRoll, removeProjectRoll, gearToProject, moveItem, projectToGear, removeProject, setProject } from '../../store/workshopActions';
import { useRules, useStore } from '../../store/store';
import { segmentsFor, worstDie } from '../../engine/projects';
import { Confirm } from '../library/parts';
import { BookLink, tip } from '../widgets';
import { Contents, ItemDialog, PropLine, hasContents, thingName, type Item } from '../gear/ItemParts';

type Project = WorkItem;

function EquipRow({ i, onNote }: { i: Item; onNote: () => void }) {
  const bn = i.bookId ? bookName(i.bookId) : '';
  return (
    <>
      <div className={`inv wsrow${hasContents(i) ? ' grp' : ''}`} data-equip={i.id}>
        <button className={`fold${hasContents(i) ? '' : ' empty'}`} onClick={() => toggleOpen(i.id)} title={t('item.fold')} aria-label={t('item.fold')} aria-expanded={i.open}>{i.open ? '▾' : '▸'}</button>
        <input value={i.name ?? bn} placeholder={bn || t('ws.equipPlaceholder')} title={bn ? t('item.byBook', { name: bn }) : undefined} onChange={(e) => setItemName(i.id, e.target.value, bn)} />
        <input type="number" min={1} max={99} value={i.qty} title={t('item.qtyHow')} onChange={(e) => setQty(i.id, +e.target.value)} />
        <button className={`note${i.note ? ' has' : ''}`} onClick={onNote} title={t('item.noteProps')} aria-label={t('item.noteProps')}>✎</button>
        <button data-act="to-gear" onClick={() => moveItem(i.id, 'gear')} title={t('ws.equipToGear')} aria-label={t('ws.equipToGear')}>→</button>
        <button onClick={() => removeItem(i.id)} title={t('remove')} aria-label={t('remove')}>✕</button>
      </div>
      <PropLine x={i} />
      {i.open && <div className="sub"><Contents x={i} /></div>}
    </>
  );
}

function ProjectRow({ w, onNote }: { w: Project; onNote: () => void }) {
  const [panel, setPanel] = useState<'roll' | 'log' | null>(null);
  const done = w.total !== undefined && w.total > 0 && (w.done ?? 0) >= w.total;
  const n = (v: string) => (v === '' ? undefined : +v);
  const last = latest(w);
  const flip = (p: 'roll' | 'log') => setPanel(panel === p ? null : p);
  return (
    <>
      <div className={`inv prodrow${hasContents(w) ? ' grp' : ''}${done ? ' done' : ''}`} data-project={w.id}>
        <button className={`fold${hasContents(w) ? '' : ' empty'}`} onClick={() => toggleOpen(w.id)} title={t('item.fold')} aria-label={t('item.fold')} aria-expanded={w.open}>{w.open ? '▾' : '▸'}</button>
        <input data-f="name" value={w.name} placeholder={t('ws.projectPlaceholder')} onChange={(e) => setProject(w.id, { name: e.target.value })} />
        <span className="prog">
          <input data-f="done" type="number" min={0} value={w.done ?? ''} title={t('ws.done')} aria-label={t('ws.done')} onChange={(e) => setProject(w.id, { done: n(e.target.value) })} />
          <span>/</span>
          <input data-f="total" type="number" min={0} value={w.total ?? ''} title={t('ws.total')} aria-label={t('ws.total')} onChange={(e) => setProject(w.id, { total: n(e.target.value) })} />
        </span>
        <input data-f="qty" type="number" min={0} value={w.qty} title={t('ws.qty')} aria-label={t('ws.qty')} onChange={(e) => setProject(w.id, { qty: +e.target.value })} />
        <button className={`note${w.note ? ' has' : ''}`} onClick={onNote} title={t('item.noteProps')} aria-label={t('item.noteProps')}>✎</button>
        <button data-act="to-gear" onClick={() => projectToGear(w.id)} title={t('ws.projectToGear')} aria-label={t('ws.projectToGear')}>→</button>
        <button onClick={() => removeProject(w.id)} title={t('remove')} aria-label={t('remove')}>✕</button>
      </div>
      <div className="row prog-ctl">
        <button data-act="dec" onClick={() => setProject(w.id, { done: Math.max(0, (w.done ?? 0) - 1) })} title={t('ws.dec')} aria-label={t('ws.dec')}>−</button>
        <button data-act="inc" onClick={() => setProject(w.id, { done: Math.min(w.total ?? Infinity, (w.done ?? 0) + 1) })} title={t('ws.inc')} aria-label={t('ws.inc')}>+</button>
        {w.total !== undefined && w.total > 0 && (
          <span className="bar" role="progressbar" aria-label={thingName(w) || t('ws.progress')} aria-valuemin={0} aria-valuemax={w.total} aria-valuenow={Math.min(w.done ?? 0, w.total)}>
            <i style={{ width: `${Math.min(100, ((w.done ?? 0) / w.total) * 100)}%` }} />
          </span>
        )}
        <button data-act="roll" className={`small${panel === 'roll' ? ' on' : ''}`} aria-expanded={panel === 'roll'} onClick={() => flip('roll')}>{t('ws.roll')}</button>
        {w.log.length > 0 && (
          <button data-act="log" className={`small last${panel === 'log' ? ' on' : ''}`} aria-expanded={panel === 'log'} title={t('ws.log', { n: w.log.length })} onClick={() => flip('log')}>
            {last && <>{shortDay(last.at)} <span className="dice">{last.dice.join('·')}</span> <b>{signed(last.delta)}</b> · </>}{t('ws.log', { n: w.log.length })}
          </button>
        )}
      </div>
      {panel === 'roll' && <RollForm w={w} onDone={() => setPanel(null)} />}
      {panel === 'log' && <ProjectLog w={w} />}
      <PropLine x={w} />
      {w.open && <div className="sub"><WorkLoad w={w} /><Contents x={w} /></div>}
    </>
  );
}

const signed = (v: number) => (v < 0 ? `−${-v}` : `+${v}`);
const shortDay = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const today = () => new Date().toLocaleDateString('en-CA');
const latest = (w: Project) => w.log.reduce<Project['log'][number] | undefined>((a, e) => (!a || e.at >= a.at ? e : a), undefined);

/** One roll in one row: click die faces as rolled, segments follow the book (editable), note, date (today unless changed). */
function RollForm({ w, onDone }: { w: Project; onDone: () => void }) {
  const [dice, setDice] = useState<number[]>([]);
  const [worst, setWorst] = useState(false);
  const [segs, setSegs] = useState<number | null>(null); // null = follow the dice
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const delta = segs ?? segmentsFor(worst ? worstDie(dice) : dice);
  const can = dice.length > 0 || segs !== null;
  const add = () => {
    if (!can) return;
    const at = date === today() ? new Date().toISOString() : new Date(`${date || today()}T12:00:00`).toISOString();
    addProjectRoll(w.id, { dice, delta, note, at });
    onDone();
  };
  const put = (next: number[]) => { setDice(next); setSegs(null); };
  return (
    <div className="rollform" data-roll={w.id}>
      <span className="faces" role="group" aria-label={t('ws.logDice')}>
        {[1, 2, 3, 4, 5, 6].map((f) => <button key={f} data-face={f} onClick={() => put([...dice, f])} title={t('ws.addDie', { n: f })}>{f}</button>)}
      </span>
      <span className="rolled" data-f="dice">
        {dice.length ? dice.join(' ') : <span className="small">{t('ws.logDiceHint')}</span>}
        {dice.length > 0 && <button className="small" onClick={() => put(dice.slice(0, -1))} title={t('ws.undoDie')} aria-label={t('ws.undoDie')}>⌫</button>}
      </span>
      <label className="small" title={t('ws.logWorstHow')}><input type="checkbox" checked={worst} onChange={(e) => { setWorst(e.target.checked); setSegs(null); }} /> {t('ws.logWorst')}</label>
      <span className="segs" title={t('ws.logSegs')}>
        =
        <input data-f="segs" type="number" value={delta} aria-label={t('ws.logSegs')} onChange={(e) => setSegs(Math.trunc(+e.target.value) || 0)} />
        <span className="small">{t('ws.segsWord')}</span>
      </span>
      <input data-f="note" className="grow" value={note} placeholder={t('ws.logNote')} aria-label={t('ws.logNote')} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
      <input data-f="date" type="date" value={date} aria-label={t('ws.logDate')} onChange={(e) => setDate(e.target.value)} />
      <button data-act="log-add" className="take" disabled={!can} onClick={add}>{t('ws.logAdd')}</button>
    </div>
  );
}

/** Roll history of a project, newest first. */
function ProjectLog({ w }: { w: Project }) {
  const sum = w.log.reduce((a, e) => a + e.delta, 0);
  const shown = [...w.log].reverse().sort((a, b) => b.at.localeCompare(a.at));
  return (
    <div className="sub projlog" data-log={w.id}>
      {shown.map((e) => (
        <div className="row logrow" key={e.id} data-entry={e.id}>
          <span className="small day">{shortDay(e.at)}</span>
          <span className="dice">{e.dice.join('·') || '—'}</span>
          <b>{signed(e.delta)}</b>
          <span className="small" style={{ flex: 1 }}>{e.note}</span>
          <Confirm label="✕" ask={t('ws.logDelAsk')} onYes={() => removeProjectRoll(w.id, e.id)} />
        </div>
      ))}
      {sum !== (w.done ?? 0) && <div className="small">{t('ws.logSum', { sum, done: w.done ?? 0 })}</div>}
    </div>
  );
}

/** Load per piece of a project (used once it is moved to gear). */
function WorkLoad({ w }: { w: Project }) {
  const rules = useRules();
  if (!rules.load) return null;
  return (
    <label className="row" style={{ margin: '0 0 6px', color: 'var(--ink)' }}>
      {t('item.loadEach')}
      <input type="number" min={0} max={9} style={{ width: 56 }} value={w.load} onChange={(e) => setLoad(w.id, +e.target.value)} />
    </label>
  );
}

export function Workshop() {
  const doc = useStore((s) => s.doc)!;
  const [note, setNote] = useState<string | null>(null);
  const equip = doc.items.filter((i) => i.place === 'workshop');
  const ownGear = doc.items.filter((i) => i.place === 'gear' && !i.bookId);
  const movable = doc.items.filter((i) => i.place === 'gear' && !i.slots?.length);
  return (
    <main id="workshop" className="wide1">
      <section>
        <h2 {...tip('tip.wsEquip')}>{t('ws.equipment')}</h2>
        <div data-testid="equipment">
          {equip.length > 0 && <div className="inv wsrow head"><span /><span>{t('ws.col.equip')}</span><span>{t('ws.col.qty')}</span><span /><span /><span /></div>}
          {equip.map((i) => <EquipRow key={i.id} i={i} onNote={() => setNote(i.id)} />)}
          {!equip.length && <div className="small" style={{ margin: '6px 0' }}>{t('ws.equipEmpty')}</div>}
        </div>
        <select aria-label={t('ws.equipAdd')} value="" style={{ width: '100%', marginTop: 6 }}
          onChange={(e) => {
            const v = e.target.value;
            if (v === 'new') addCustomItem('workshop');
            else if (v) moveItem(v, 'workshop');
          }}>
          <option value="">{t('ws.equipAdd')}</option>
          <option value="new">{t('ws.equipNew')}</option>
          {movable.length > 0 && <optgroup label={t('ws.fromGear')}>{movable.map((i) => <option key={i.id} value={i.id}>{thingName(i) || t('item.unnamed')}</option>)}</optgroup>}
        </select>
      </section>
      <section>
        <h2 {...tip('tip.wsProjects')}>{t('ws.projects')}<BookLink page={270} /></h2>
        <div data-testid="projects">
          {doc.workshop.length > 0 && <div className="inv prodrow head"><span /><span>{t('ws.col.project')}</span><span>{t('ws.col.progress')}</span><span>{t('ws.col.qty')}</span><span /><span /><span /></div>}
          {doc.workshop.map((w) => <ProjectRow key={w.id} w={w} onNote={() => setNote(w.id)} />)}
          {!doc.workshop.length && <div className="small" style={{ margin: '6px 0' }}>{t('ws.projectsEmpty')}</div>}
        </div>
        <select aria-label={t('ws.projectAdd')} value="" style={{ width: '100%', marginTop: 6 }}
          onChange={(e) => {
            const v = e.target.value;
            if (v === 'new') addProject();
            else if (v) gearToProject(v);
          }}>
          <option value="">{t('ws.projectAdd')}</option>
          <option value="new">{t('ws.projectNew')}</option>
          {ownGear.length > 0 && <optgroup label={t('ws.fromGear')}>{ownGear.map((i) => <option key={i.id} value={i.id}>{thingName(i) || t('item.unnamed')}</option>)}</optgroup>}
        </select>
      </section>
      {note && <ItemDialog id={note} onClose={() => setNote(null)} />}
    </main>
  );
}

// Start screen: no sheet open. Character cards (click opens), or a welcome when there are none.
import { useCallback, useEffect, useState } from 'react';
import * as db from '../../api/db';
import { t } from '../../i18n';
import { bookName } from '../../store/content';
import { openCharacter } from '../../store/library';
import { openWizard } from '../../wizard/state';
import { ImportBox } from '../library/Data';
import { errText, fmtDate } from '../library/parts';
import './home.css';

export function Home() {
  const [rows, setRows] = useState<db.CharacterRow[] | null>(null);
  const [camps, setCamps] = useState<db.CampaignRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [msg, setMsg] = useState('');

  const reload = useCallback(async () => {
    try {
      setRows((await db.listCharacters(false)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      setCamps(await db.listCampaigns());
    } catch (e) {
      setMsg(errText(e));
    }
  }, []);
  useEffect(() => void reload(), [reload]);

  const open = (id: string) => openCharacter(id).catch((e) => setMsg(errText(e)));
  const campName = (id: string | null) => camps.find((c) => c.id === id)?.name ?? '';
  if (!rows) return <main className="home"><p className="small">{t('loading')}</p></main>;

  return (
    <main className="home" data-testid="home">
      <h1>{t('home.title')}</h1>
      {rows.length === 0 ? <p className="lead">{t('home.welcome')}</p> : <h2>{t('home.characters')}</h2>}
      <div className="cards">
        {rows.map((r) => (
          <button key={r.id} className="card" onClick={() => void open(r.id)} data-testid="home-card" data-id={r.id}>
            <span className="pb">{bookName(r.playbook ?? '')}</span>
            <b className="nm">{r.name || t('library.unnamed')}</b>
            {r.alias && <span className="al">«{r.alias}»</span>}
            {r.campaignId && <span className="small">{campName(r.campaignId)}</span>}
            <span className="small">{fmtDate(r.updatedAt)}</span>
          </button>
        ))}
        <button className="card add" onClick={openWizard} data-testid="new-character">
          <span className="plus">+</span>
          <b>{t('home.new')}</b>
        </button>
      </div>
      <div className="row">
        <button onClick={() => setImporting(!importing)} className={importing ? 'on' : ''}>{t('home.import')}</button>
      </div>
      {importing && <div className="imp"><ImportBox onDone={() => void reload()} /></div>}
      {msg && <p className="warn">{msg}</p>}
    </main>
  );
}

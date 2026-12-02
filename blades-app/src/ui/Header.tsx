import { t } from '../i18n';
import { bookName } from '../store/content';
import { setDay, setField } from '../store/actions';
import { useRules, useStore } from '../store/store';
import { TABS, useUi, type Tab } from '../store/ui';
import { openWizard } from '../wizard/state';
import { QuickSwitch } from './library/QuickSwitch';
import { closeCharacter } from '../store/session';

export function Header() {
  const doc = useStore((s) => s.doc)!;
  const { saveState, saveError, past, future } = useStore();
  const rules = useRules();
  const { tab, tips, set } = useUi();
  const go = (x: Tab) => set({ tab: x });
  return (
    <header>
      <h1>{bookName(doc.playbookId)}</h1>
      <input aria-label={t('name')} data-testid="name" value={doc.name} placeholder={t('name')} style={{ width: 180 }} onChange={(e) => setField('name', e.target.value)} />
      <input aria-label={t('alias')} value={doc.alias} placeholder={t('alias')} style={{ width: 110 }} onChange={(e) => setField('alias', e.target.value)} />
      {rules.dayCounter && (
        <span className="row" style={{ gap: 4 }} data-tip={t('tip.day')}>
          {t('day')}<input type="number" min={1} value={doc.day} style={{ width: 62 }} onChange={(e) => setDay(+e.target.value)} />
        </span>
      )}
      <button onClick={() => void closeCharacter()} data-testid="home-btn">{t('home.back')}</button>
      <QuickSwitch />
      <nav className="tabs">
        {TABS.map((x) => (
          <button key={x} className={tab === x ? 'on' : ''} onClick={() => go(x)}>{t(`tab.${x}`)}</button>
        ))}
      </nav>
      <button onClick={openWizard} data-testid="new-character">{t('wiz.new')}</button>
      <button onClick={() => useStore.getState().undo()} disabled={!past.length} title={t('undo')} aria-label={t('undo')}>↶</button>
      <button onClick={() => useStore.getState().redo()} disabled={!future.length} title={t('redo')} aria-label={t('redo')}>↷</button>
      <button className={tab === 'library' ? 'on' : ''} onClick={() => go(tab === 'library' ? 'sheet' : 'library')} data-testid="library-btn">{t('library')}</button>
      <button onClick={() => window.print()} title={t('print')} aria-label={t('print')}>{t('print')}</button>
      <span className={`save ${saveState}`} data-testid="save-state" title={saveError}>{t(`save.${saveState}`)}{saveError ? `: ${saveError.slice(0, 80)}` : ''}</span>
      <button className={tab === 'settings' ? 'on' : ''} onClick={() => go(tab === 'settings' ? 'sheet' : 'settings')} title={t('settings')} aria-label={t('settings')}>⚙</button>
      <button className={tips ? 'on' : ''} onClick={() => set({ tips: !tips })} title={t('tips.toggle')} aria-label={t('tips.toggle')} aria-pressed={tips}>?</button>
    </header>
  );
}

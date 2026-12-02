// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from '../../../App';
import * as db from '../../../api/db';
import { setLang } from '../../../i18n';
import { newCharacter } from '../../../store/actions';
import { useStore } from '../../../store/store';
import { useUi } from '../../../store/ui';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement;
const q = (s: string) => host.querySelector<HTMLElement>(s);
const qa = (s: string) => [...host.querySelectorAll<HTMLElement>(s)];
const click = (el: Element) => act(async () => void el.dispatchEvent(new MouseEvent('click', { bubbles: true })));
const settle = () => act(async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0)); });
const mount = async () => {
  await act(async () => root.render(<App />));
  await settle();
};

beforeEach(() => {
  localStorage.clear();
  setLang('ru');
  useUi.setState({ lang: 'ru', tab: 'sheet', tips: false, lastCharacter: undefined });
  useStore.setState({ doc: null });
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe('start screen', () => {
  it('no characters: welcome and "new character", no sheet is created', async () => {
    await mount();
    expect(q('[data-testid=home]')).toBeTruthy();
    expect(qa('[data-testid=home-card]')).toHaveLength(0);
    expect(q('[data-testid=new-character]')).toBeTruthy();
    expect(await db.listCharacters()).toHaveLength(0);
  });

  it('characters exist: cards, a click opens the sheet, "← Персонажи" goes back', async () => {
    await db.saveCharacter(newCharacter('leech', { name: 'Сандр' }));
    await db.saveCharacter(newCharacter('cutter', { name: 'Ру' }));
    await mount();
    const cards = qa('[data-testid=home-card]');
    expect(cards.map((c) => c.querySelector('.nm')!.textContent).sort()).toEqual(['Ру', 'Сандр']);
    await click(cards.find((c) => c.textContent!.includes('Сандр'))!);
    await settle();
    expect(useStore.getState().doc?.name).toBe('Сандр');
    expect(q('[data-testid=home]')).toBeNull();
    await click(q('[data-testid=home-btn]')!);
    await settle();
    expect(useStore.getState().doc).toBeNull();
    expect(q('[data-testid=home]')).toBeTruthy();
  });
});

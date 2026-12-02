// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { setLang } from '../../i18n';
import { setHasRulebook } from '../../rulebook/presence';
import { BookLink } from '../widgets';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('page link is hidden until a rulebook is imported, then a quiet "стр. N"', async () => {
  setLang('ru');
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  setHasRulebook(false);
  await act(async () => root.render(<h2>Стресс<BookLink page={18} /></h2>));
  expect(host.querySelector('.booklink')).toBeNull();
  await act(async () => setHasRulebook(true));
  expect(host.querySelector('.booklink')!.textContent).toBe('стр. 18');
  act(() => root.unmount());
  host.remove();
});

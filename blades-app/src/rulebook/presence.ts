// Whether a rulebook is imported: "p. N" links are hidden until there is a book to open.
import { create } from 'zustand';
import { listRulebooks } from '../api/rulebook';

export const useHasRulebook = create<{ has: boolean }>()(() => ({ has: false }));
export const setHasRulebook = (has: boolean) => useHasRulebook.setState({ has });

export async function refreshRulebookPresence(): Promise<void> {
  setHasRulebook(await listRulebooks().then((b) => b.length > 0, () => false));
}

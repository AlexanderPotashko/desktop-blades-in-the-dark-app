// Which character is open: start-up (start screen with cards), create, import from the prototype, close.
import * as db from '../api/db';
import { importPrototype } from '../engine/importPrototype';
import { Character, type TableRules } from '../model';
import { newCharacter } from './actions';
import { useStore } from './store';
import { useUi } from './ui';

async function open(doc: Character, campaignId?: string | null) {
  await useStore.getState().flush('switch');
  const rules = campaignId ? (await db.listCampaigns()).find((c) => c.id === campaignId)?.rules : undefined;
  await db.saveCharacter(doc);
  useStore.getState().open(doc, { rules, campaignId: campaignId ?? undefined });
  useUi.getState().set({ lastCharacter: doc.id, tab: 'sheet' });
}

/** Loads settings and shows the start screen (character cards); no sheet is opened or created. */
export async function boot(): Promise<void> {
  await useUi.getState().load();
  useStore.getState().close();
}

/** Saves the open sheet and goes back to the start screen. */
export async function closeCharacter(): Promise<void> {
  await useStore.getState().flush('close');
  useStore.getState().close();
}

export const createCharacter = (playbookId: string) => open(newCharacter(playbookId));

/** Reads a charsheet.html JSON export and opens it; the prototype's table rules become the sheet's own. Returns warnings. */
export async function importFromPrototype(text: string): Promise<string[]> {
  const r = importPrototype(JSON.parse(text));
  const doc = Character.parse({ ...r.character, rulesOverride: r.rules satisfies TableRules }); // fails here, not at the first save
  await open(doc);
  return r.warnings;
}

/** Opens a ready sheet (the creation wizard result) and makes it the current one. */
export const openCharacter = (doc: Character) => open(doc);

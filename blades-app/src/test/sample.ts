// Tests: the app now starts on the character cards; this opens the sample Leech the sheet tests expect.
import { act } from 'react';
import { newCharacter } from '../store/actions';
import { openCharacter } from '../store/session';

export const openSample = () => act(async () => void (await openCharacter(newCharacter('leech', { withBuild: true, name: 'Новый персонаж' }))));

/** Long-term project (book p.270): segments by the best die: 1-3 -> 1, 4-5 -> 2, 6 -> 3, two 6s -> 5. Empty -> 0. */
export function segmentsFor(dice: number[]): number {
  if (!dice.length) return 0;
  const max = Math.max(...dice);
  if (max === 6) return dice.filter((d) => d === 6).length >= 2 ? 5 : 3;
  return max >= 4 ? 2 : 1;
}

/** "6 4 2", "6,4,2", "642" -> [6,4,2]; anything but digits 1-6 is ignored. */
export const parseDice = (s: string): number[] => [...s].filter((c) => /[1-6]/.test(c)).map(Number);

/** Zero-dice roll: you roll 2d6 and take the lower one. */
export const worstDie = (dice: number[]): number[] => (dice.length ? [Math.min(...dice)] : []);

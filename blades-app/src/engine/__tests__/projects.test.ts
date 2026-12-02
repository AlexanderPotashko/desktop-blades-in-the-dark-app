import { describe, expect, it } from 'vitest';
import { parseDice, segmentsFor, worstDie } from '../projects';

describe('projects', () => {
  it('segments by best die', () => {
    expect(segmentsFor([])).toBe(0);
    expect(segmentsFor([1, 3, 2])).toBe(1);
    expect(segmentsFor([4, 1])).toBe(2);
    expect(segmentsFor([6, 4])).toBe(3);
    expect(segmentsFor([6, 6, 2])).toBe(5);
  });
  it('parses dice and takes the worst', () => {
    expect(parseDice('6 4,2')).toEqual([6, 4, 2]);
    expect(parseDice('642')).toEqual([6, 4, 2]);
    expect(parseDice('079x')).toEqual([]);
    expect(segmentsFor(worstDie([6, 2]))).toBe(1);
  });
});

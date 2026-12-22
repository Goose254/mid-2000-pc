import { describe, expect, it } from 'vitest';
import { programUse } from '../programUseStore';

const DAY = 24 * 60 * 60 * 1000;
const NOW = 100 * DAY;

describe('programUse', () => {
  it('compte les lancements des trente derniers jours', () => {
    expect(programUse(Array.from({ length: 12 }, (_, day) => NOW - day * DAY).reverse(), NOW)).toEqual({ frequency: 'frequently', last: NOW });
    expect(programUse([NOW - 3 * DAY, NOW - 2 * DAY, NOW - DAY], NOW).frequency).toBe('occasionally');
  });

  it('oublie les lancements plus anciens, mais garde la dernière date', () => {
    const old = Array.from({ length: 12 }, () => NOW - 40 * DAY);
    expect(programUse(old, NOW)).toEqual({ frequency: 'rarely', last: NOW - 40 * DAY });
  });

  it("n'a pas de date pour un programme jamais lancé", () => {
    expect(programUse(undefined, NOW)).toEqual({ frequency: 'rarely', last: undefined });
  });
});

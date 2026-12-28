import { describe, expect, it } from 'vitest';

import { daylight, lightAt } from './light';

const at = (month: number, day: number, hour: number, minute = 0) => new Date(2005, month - 1, day, hour, minute);

describe('la lumière de la pièce', () => {
  it('suit les saisons', () => {
    const winter = daylight(at(12, 21, 12));
    const summer = daylight(at(6, 21, 12));
    expect(winter.sunset - winter.sunrise).toBeGreaterThan(8);
    expect(winter.sunset - winter.sunrise).toBeLessThan(9);
    expect(summer.sunset - summer.sunrise).toBeGreaterThan(15.3);
    expect(summer.sunset - summer.sunrise).toBeLessThan(16.3);
  });

  it('passe du jour aux stores, puis à la lampe, puis à la nuit', () => {
    expect(lightAt(at(12, 21, 4))).toBe('night');
    expect(lightAt(at(12, 21, 11))).toBe('day');
    expect(lightAt(at(12, 21, 16))).toBe('blinds');
    expect(lightAt(at(12, 21, 19))).toBe('evening');
    expect(lightAt(at(12, 21, 23, 45))).toBe('night');
  });

  it('laisse le jour entrer plus longtemps en été', () => {
    expect(lightAt(at(6, 21, 7))).toBe('day');
    expect(lightAt(at(6, 21, 17))).toBe('day');
    expect(lightAt(at(6, 21, 23))).toBe('evening');
  });
});

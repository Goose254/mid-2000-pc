import { describe, expect, it } from 'vitest';
import { SCHEME_COLORS, withScheme } from '../displayStore';

describe('withScheme', () => {
  it('apporte la couleur du Bureau du nouveau modèle', () => {
    expect(withScheme({ scheme: 'blue', color: SCHEME_COLORS.blue }, 'silver')).toEqual({ scheme: 'silver', color: SCHEME_COLORS.silver });
  });

  it("garde la couleur choisie par l'utilisateur", () => {
    expect(withScheme({ scheme: 'blue', color: '#123456' }, 'olive').color).toBe('#123456');
  });
});

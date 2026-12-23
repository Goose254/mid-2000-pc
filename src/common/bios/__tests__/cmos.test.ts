import { describe, expect, it } from 'vitest';
import { bootOrder, defaultValues, isPasswordValid, parseCmos, passwordRequired, replaceValues, valueKey } from '../cmos';

const factory = parseCmos(null);
const withValues = (values: Record<string, number>) => ({ ...factory, values: { ...factory.values, ...values } });

describe('mémoire CMOS', () => {
  it('répare un contenu illisible', () => {
    const key = valueKey('advbios', 'boot1');
    expect(parseCmos({ values: { [key]: 99 }, userPassword: 3 })).toEqual(factory);
    expect(parseCmos({ values: { [key]: 2 } }).values[key]).toBe(2);
  });

  it('« Load Defaults » épargne la page standard, sauf depuis celle-ci', () => {
    const halt = valueKey('standard', 'halt-on');
    const cache = valueKey('advbios', 'l1');
    const changed = { ...factory.values, [halt]: 4 };
    const safe = replaceValues(changed, defaultValues('fail'), null);
    expect(safe[halt]).toBe(4);
    expect(safe[cache]).toBe(1);
    expect(replaceValues(changed, defaultValues('fail'), 'standard')[halt]).toBe(0);
  });

  it('suit l’ordre d’amorçage du Setup', () => {
    expect(bootOrder(factory)).toEqual(['Floppy', 'HDD-0', 'CD-ROM']);
    const noDisk = { [valueKey('advbios', 'boot2')]: 8, [valueKey('advbios', 'bootother')]: 1 };
    expect(bootOrder(withValues(noDisk))).toEqual(['Floppy', 'CD-ROM']);
    expect(bootOrder(withValues({ ...noDisk, [valueKey('advbios', 'bootother')]: 0 }))).toEqual(['Floppy', 'CD-ROM', 'HDD-0']);
  });

  it('demande le mot de passe pour le Setup, ou à chaque démarrage', () => {
    expect(passwordRequired(factory, true)).toBe(false);
    const protectedCmos = { ...factory, supervisorPassword: 'award' };
    expect(passwordRequired(protectedCmos, true)).toBe(true);
    expect(passwordRequired(protectedCmos, false)).toBe(false);
    const system = { ...protectedCmos, values: { ...factory.values, [valueKey('advbios', 'security')]: 1 } };
    expect(passwordRequired(system, false)).toBe(true);
    expect(isPasswordValid(protectedCmos, 'award')).toBe(true);
    expect(isPasswordValid(protectedCmos, '')).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { DEFAULT_WEB_OPTIONS, optionsStyle, PRIVACY_LEVELS, SECURITY_LEVELS } from '../webOptions';

describe('options Internet', () => {
  it('ne changent rien aux pages tant qu’on n’y touche pas', () => {
    expect(optionsStyle(DEFAULT_WEB_OPTIONS)).toBe('');
  });

  it('règlent le soulignement des liens et les images', () => {
    expect(optionsStyle({ ...DEFAULT_WEB_OPTIONS, underline: 'never' })).not.toContain(':hover');
    expect(optionsStyle({ ...DEFAULT_WEB_OPTIONS, underline: 'hover' })).toContain('a:hover');
    expect(optionsStyle({ ...DEFAULT_WEB_OPTIONS, showsPictures: false })).toContain('visibility: hidden');
  });

  it('décrivent chaque niveau', () => {
    for (const level of SECURITY_LEVELS) expect(i18n.exists(`InternetExplorer:options.securityLevel.${level}.note`)).toBe(true);
    for (const level of PRIVACY_LEVELS) expect(i18n.exists(`InternetExplorer:options.privacyLevel.${level}.note`)).toBe(true);
  });
});

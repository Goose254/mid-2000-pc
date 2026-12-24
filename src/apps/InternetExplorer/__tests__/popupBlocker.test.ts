import { describe, expect, it } from 'vitest';

import { blocksPopup, isAllowedSite, siteOf } from '../popupBlocker';
import { DEFAULT_WEB_OPTIONS } from '../webOptions';

const URL_ = 'http://membres.toile2000.pc/moi/';

describe('bloqueur de fenêtres publicitaires intempestives', () => {
  it('lit le site d’une adresse, tapée ou visitée', () => {
    expect(siteOf(URL_)).toBe('membres.toile2000.pc');
    expect(siteOf('  WWW.Toile2000.pc/page?q=1 ')).toBe('www.toile2000.pc');
    expect(siteOf('')).toBe('');
  });

  it('un site autorisé vaut pour ses sous-domaines, pas pour ses voisins', () => {
    expect(isAllowedSite('membres.toile2000.pc', ['toile2000.pc'])).toBe(true);
    expect(isAllowedSite('membres.toile2000.pc', ['*.toile2000.pc'])).toBe(true);
    expect(isAllowedSite('fauxtoile2000.pc', ['toile2000.pc'])).toBe(false);
    expect(isAllowedSite('toile2000.pc', ['membres.toile2000.pc'])).toBe(false);
  });

  it('bloque d’origine, sauf les sites qu’on autorise', () => {
    expect(blocksPopup(DEFAULT_WEB_OPTIONS, URL_)).toBe(true);
    expect(blocksPopup(DEFAULT_WEB_OPTIONS, URL_, ['membres.toile2000.pc'])).toBe(false);
    expect(blocksPopup({ ...DEFAULT_WEB_OPTIONS, popupSites: ['membres.toile2000.pc'] }, URL_)).toBe(false);
    expect(blocksPopup({ ...DEFAULT_WEB_OPTIONS, blocksPopups: false }, URL_)).toBe(false);
  });

  it('le niveau « Bas » laisse faire les sites sécurisés', () => {
    const low = { ...DEFAULT_WEB_OPTIONS, popupLevel: 'low' as const };
    expect(blocksPopup(low, 'https://banque.pc/')).toBe(false);
    expect(blocksPopup(low, URL_)).toBe(true);
  });
});

import { beforeAll, describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { WEB_SITES } from '@/common/constants/webSites';
import { pendingUpdates, UPDATES, useUpdatesStore } from '@/common/stores/updatesStore';
import { fetchPage } from '../sites';

const htmlOf = async (path: string): Promise<string> => {
  const page = await fetchPage(WEB_SITES.windowsUpdate + path);
  return page.kind === 'html' ? page.html : '';
};

beforeAll(async () => {
  await i18n.changeLanguage('fr');
  useUpdatesStore.getState().change({ installed: [] });
});

describe('Windows Update', () => {
  it('les sites de Windows répondent', async () => {
    for (const url of Object.values(WEB_SITES)) expect((await fetchPage(url)).kind, url).toBe('html');
  });

  it('propose, installe, puis ne propose plus', async () => {
    expect(await htmlOf('analyse?mode=rapide')).not.toContain('name="nForce"');
    expect(await htmlOf('analyse?mode=complet')).toContain('name="nForce"');
    expect(await htmlOf('installer?KB823980=1&inconnu=1')).toContain('KB823980');
    expect(pendingUpdates()).toHaveLength(Object.keys(UPDATES).length - 1);
    expect(await htmlOf('analyse?mode=complet')).not.toContain('KB823980');
    expect(await htmlOf('historique')).toContain('KB823980');
  });

  it('rien de coché, rien d’installé', async () => {
    const before = pendingUpdates();
    await htmlOf('installer');
    expect(pendingUpdates()).toEqual(before);
  });
});

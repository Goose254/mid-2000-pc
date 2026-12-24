import type { Page } from '@playwright/test';
import { expect, test, type XpDesktop } from './fixtures';

const SITE = 'www.habillage-xp.pc';
const scheme = (page: Page) => page.evaluate(() => document.documentElement.dataset.colorScheme);
const item = (page: Page, name: string) => page.locator(`[data-itemkey$="${name}"]`);
/** L'ordinateur redémarre : on accélère l'horloge jusqu'au bureau. */
const restart = async (xp: XpDesktop, page: Page) => {
  const account = page.locator('[class*=accountTile]').first();
  await expect(xp.taskbar).toBeHidden({ timeout: 15_000 });
  for (let second = 0; second < 90 && !(await account.isVisible()); second += 1) await page.clock.runFor(1000);
  await xp.logon();
};
const download = async (xp: XpDesktop, page: Page, file: RegExp) => {
  await xp.run(SITE);
  await page.getByRole('link', { name: file }).click();
  await xp.dialog('Téléchargement de fichier').getByRole('button', { name: 'Ouvrir' }).click();
  const transfer = page.getByRole('dialog', { name: /% de .* effectués/ });
  await expect(transfer).toBeVisible();
  for (let second = 0; second < 20 && (await transfer.isVisible()); second += 1) await page.clock.runFor(1000);
};

test('un style signé par Microsoft s’ouvre depuis son archive et se choisit dans la liste', async ({ xp, page }) => {
  await download(xp, page, /Royale\.zip/);
  await item(page, 'Royale').dblclick();
  await item(page, 'Royale.msstyles').dblclick();

  const display = xp.window('Propriétés de Affichage');
  await expect(display.getByText('Media Center style')).toBeVisible();
  expect(await scheme(page)).toBe('blue');
  await display.getByRole('button', { name: 'OK' }).click();
  await expect.poll(() => scheme(page)).toBe('royale');
});

test('les styles officiels sont déjà dans la liste, et reviennent après un redémarrage', async ({ xp, page }) => {
  await xp.run('desk.cpl');
  const display = xp.window('Propriétés de Affichage');
  await display.getByRole('tab', { name: 'Apparence' }).click();
  await display.getByText('Style Windows XP').click();
  for (const name of ['Embedded Style', 'Media Center style', 'Royale', 'Zune Style']) await expect(page.getByRole('option', { name, exact: true })).toBeVisible();
  await page.getByRole('option', { name: 'Zune Style' }).click();
  await display.getByRole('button', { name: 'OK' }).click();
  await expect.poll(() => scheme(page)).toBe('zune');
  await xp.run('shutdown -r -t 0');
  await restart(xp, page);
  expect(await scheme(page)).toBe('zune');
});

test('un style d’amateur attend que uxtheme.dll soit modifiée et Windows redémarré', async ({ xp, page }) => {
  test.setTimeout(90_000);
  await download(xp, page, /uxtheme|UXTheme/);
  const patcher = xp.window('UXTheme Multi-Patcher');
  await patcher.getByRole('button', { name: 'Patch' }).click();
  const protection = xp.dialog('Protection de fichiers Windows');
  await expect(protection.getByText('version non reconnue')).toBeVisible();
  await protection.getByRole('button', { name: 'Annuler' }).click();
  await protection.getByRole('button', { name: 'Oui' }).click();
  await xp.dialog('UXTheme Multi-Patcher').getByRole('button', { name: 'Oui' }).click();
  await restart(xp, page);

  await download(xp, page, /LunaInspirat\.zip/);
  await item(page, 'Graphite').dblclick();
  await item(page, 'LunaInsp.msstyles').dblclick();
  const display = xp.window('Propriétés de Affichage');
  await expect(display.getByText('LunaInsp')).toBeVisible();
  await display.getByRole('button', { name: 'OK' }).click();
  await expect.poll(() => scheme(page)).toBe('inspirat-graphite');
});

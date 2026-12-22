import { expect, test } from './fixtures';

test('un point de restauration remet les réglages et garde les documents', async ({ xp, page }) => {
  await xp.run('rstrui');
  const wizard = xp.window('Restauration du système');
  const next = wizard.getByRole('button', { name: 'Suivant >' });
  await wizard.getByText('Créer un point de restauration').click();
  await next.click();
  await page.keyboard.type('Avant les essais');
  await page.keyboard.press('Enter');
  await expect(wizard).toContainText('Nouveau point de restauration');

  // Un réglage et un document apparus depuis.
  await page.evaluate(() => localStorage.setItem('mid-2000-pc-essai-v1', '1'));
  await xp.run('cmd');
  const prompt = xp.window('Invite de commandes');
  await expect(prompt).toBeVisible();
  await page.keyboard.type('echo bonjour> C:\\Apres.txt');
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mid-2000-pc-fs-v1'))).toContain('"Apres.txt"');
  await xp.close(prompt);

  await wizard.getByRole('button', { name: 'Démarrage' }).click();
  await next.click();
  await expect(wizard.getByRole('option', { name: 'Avant les essais' })).toHaveAttribute('aria-selected', 'true');
  await next.click();
  await next.click();
  await expect(wizard).toContainText('Restauration en cours');

  // Windows s'arrête, puis la page se recharge : le BIOS revient.
  await page.waitForEvent('load', { timeout: 30_000 });
  const stored = await page.evaluate(() => ({ setting: localStorage.getItem('mid-2000-pc-essai-v1'), disk: localStorage.getItem('mid-2000-pc-fs-v1') }));
  expect(stored.setting).toBeNull();
  expect(stored.disk).toContain('"Apres.txt"');
});

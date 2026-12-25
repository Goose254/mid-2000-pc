import { expect, test } from './fixtures';
import { download } from './installs';

/** L'écran du PC pendant que l'émulateur l'occupe ; caché tant que KolibriOS n'y a rien écrit. */
const SCREEN = 'Écran du PC, sous KolibriOS';

test('la disquette de Julien s’écrit, démarre un autre système, et Windows revient', async ({ xp, page }) => {
  test.slow();
  await download(xp, 'disquette', 'la disquette de Julien');
  // La page du site porte le même nom.
  await xp.close(xp.window('Internet Explorer'));
  const tool = xp.window('Disquette de Julien');
  const status = tool.getByRole('status');
  await expect(status).toHaveText('Le lecteur A: est vide.');
  await tool.getByRole('button', { name: 'Insérer...' }).click();
  await xp.windows.last().getByText('Disquette neuve').dblclick();
  await expect(status).toContainText('Disquette neuve');
  await tool.getByRole('button', { name: 'Écrire' }).click();
  await expect(status).toContainText('Écriture, piste');
  await page.clock.fastForward(14_000);
  await expect(status).toContainText('Écrite et vérifiée');

  // Windows lit la disquette de l'autre système.
  await xp.run('A:');
  const files = xp.windows.last();
  await expect(files.getByText('GAMES', { exact: true })).toBeVisible();
  await xp.close(files);

  await tool.getByRole('button', { name: 'Redémarrer' }).click();
  const bios = page.getByRole('img', { name: 'BIOS' });
  await expect(bios).toBeVisible({ timeout: 20_000 });
  await page.keyboard.press('Enter');
  const screen = page.getByRole('application', { name: SCREEN });
  await expect(screen).toBeVisible({ timeout: 40_000 });
  await expect(screen.locator('canvas')).toBeVisible();

  await page.getByRole('button', { name: 'Façade du PC' }).click();
  await page.getByRole('button', { name: 'Lecteur de disquettes' }).click();
  await page.getByRole('button', { name: 'Éjecter Disquette « Julien »' }).click();
  // Sans sa disquette, il tourne toujours.
  await expect(screen).toBeVisible();
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(bios).toBeVisible();
  await expect(async () => {
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-logon-account]')).toBeVisible({ timeout: 300 });
  }).toPass({ timeout: 20_000 });
});

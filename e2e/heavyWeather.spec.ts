import { expect, test } from './fixtures';

test('jouer à « Gros Temps » : lancer, mettre en pause, changer de touche, rouvrir', async ({ xp, page }) => {
  await xp.run('grostemps');
  const heavyWeather = xp.window('Gros Temps');
  const score = heavyWeather.locator('[data-score="0"]');
  await expect(heavyWeather.getByRole('img', { name: 'Table de flipper' })).toBeVisible();
  await expect(score).toHaveText('0');

  // Ressort tendu à fond : la bille fait le tour du fronton et marque.
  await page.keyboard.down('Space');
  await page.clock.runFor(1300);
  await page.keyboard.up('Space');
  await page.clock.runFor(4000);
  await expect(score).not.toHaveText('0');

  await page.keyboard.press('F3');
  await expect(heavyWeather.getByText('F3 pour reprendre')).toBeVisible();
  const paused = await score.textContent();
  await page.clock.runFor(2000);
  await expect(score).toHaveText(paused!);

  await page.keyboard.press('F8');
  const keys = page.getByRole('dialog', { name: 'Commandes du joueur' });
  await keys.locator('[data-action=left]').click();
  await page.keyboard.press('w');
  await expect(keys.locator('[data-action=left]')).toHaveText('W');
  await keys.getByRole('button', { name: 'OK' }).click();
  await expect(keys).toHaveCount(0);

  await xp.close(heavyWeather);
  await expect(heavyWeather).toHaveCount(0);
  await xp.run('grostemps');
  await expect(score).toHaveText('0');
});

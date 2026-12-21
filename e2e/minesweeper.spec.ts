import { expect, test } from './fixtures';

test('la difficulté est retenue et l’aide s’ouvre avec F1', async ({ xp, page }) => {
  await xp.openIcon('Démineur');
  const game = xp.window('Démineur');
  await expect(game.locator('[data-row]')).toHaveCount(81);
  await xp.menu(game, 'Partie', 'Intermédiaire');
  await xp.menu(game, 'Partie', 'Couleur');
  await expect(game.locator('[data-row]')).toHaveCount(256);

  await page.keyboard.press('F1');
  await expect(xp.dialog('Aide du Démineur')).toBeVisible();
  await page.keyboard.press('Escape');

  await xp.close(game);
  await xp.openIcon('Démineur');
  await expect(game.locator('[data-row]')).toHaveCount(256);
  await expect(game.locator('[class*=monochrome]')).toBeVisible();
});

test('un drapeau protège la case et compte une mine de moins', async ({ xp }) => {
  await xp.openIcon('Démineur');
  const game = xp.window('Démineur');
  const cell = game.locator('[data-row="0"][data-col="0"]');
  await cell.click({ button: 'right' });
  await expect(game.getByRole('img', { name: 'Mines restantes : 9' })).toBeVisible();
  await cell.click();
  await expect(game.getByRole('img', { name: 'Temps : 0' })).toBeVisible();
  await game.locator('[data-row="8"][data-col="8"]').click();
  await expect(game.getByRole('img', { name: /Temps : [1-9]/ })).toBeVisible();
});

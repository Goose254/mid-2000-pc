import { expect, test } from './fixtures';

test('réduire une fenêtre conserve son contenu', async ({ xp, page }) => {
  await xp.run('notepad');
  const notepad = xp.window('Bloc-notes');
  await notepad.locator('textarea').fill('texte non enregistré');

  await xp.minimize(notepad);
  await xp.taskbarButton('Bloc-notes').click();

  await expect(notepad.locator('textarea')).toBeVisible();
  await expect(notepad.locator('textarea')).toHaveValue('texte non enregistré');

  await xp.openIcon('Mes documents');
  await page.locator('[data-itemkey]').filter({ hasText: 'Ma musique' }).dblclick();
  const explorer = xp.window('Ma musique');
  await xp.minimize(explorer);
  await xp.taskbarButton('Ma musique').click();
  await expect(explorer).toBeVisible();
});

test('la barre de titre ne sort jamais de la zone de travail', async ({ xp }) => {
  await xp.openIcon('Mes documents');
  const explorer = xp.window('Mes documents');

  await xp.dragTitleBar(explorer, 300, 1000);
  await expect.poll(async () => (await explorer.boundingBox())!.y).toBeLessThanOrEqual(740);

  await xp.dragTitleBar(explorer, 0, -1000);
  await expect.poll(async () => (await explorer.boundingBox())!.y).toBe(0);
});

test('le bouton droit ne déplace pas une fenêtre', async ({ xp }) => {
  await xp.openIcon('Démineur');
  const game = xp.window('Démineur');
  const before = (await game.boundingBox())!;

  await xp.dragTitleBar(game, 200, 100, 'right');

  const after = (await game.boundingBox())!;
  expect([after.x, after.y]).toEqual([before.x, before.y]);
});

test('relancer une application réduite la fait réapparaître', async ({ xp }) => {
  await xp.openIcon('Démineur');
  const game = xp.window('Démineur');
  await xp.minimize(game);

  await xp.openIcon('Démineur');

  await expect(game).toBeVisible();
  await expect(xp.windows).toHaveCount(1);
});

test('le Gestionnaire des tâches et son icône ramènent une fenêtre réduite', async ({ xp, page }) => {
  await xp.openIcon('Démineur');
  const game = xp.window('Démineur');
  await xp.minimize(game);
  await xp.openIcon('Gestionnaire');
  const taskManager = xp.window('Gestionnaire des tâches');

  await taskManager.getByText('Démineur').click();
  await taskManager.getByRole('button', { name: 'Basculer vers' }).click();
  await expect(game).toBeVisible();

  await xp.taskbarButton('Gestionnaire').click();
  await xp.minimize(taskManager);
  await page.locator('[class*=taskbarTools] img').first().dblclick();
  await expect(taskManager).toBeVisible();
});

test('fermer la session vide le bureau', async ({ xp, page }) => {
  await xp.openIcon('Démineur');
  await xp.openIcon('Gestionnaire');
  await expect(xp.windows).toHaveCount(2);

  await xp.logOff();
  await page.clock.runFor(5000);
  await xp.logon();

  await expect(xp.windows).toHaveCount(0);
  await expect(xp.taskbar.getByRole('button', { name: 'Volume' })).toBeVisible();
  // Sécurité, réseau et volume : plus celle du Gestionnaire des tâches.
  await expect(page.locator('[class*=taskbarTools] img')).toHaveCount(3);
});

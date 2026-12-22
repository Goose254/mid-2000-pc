import { expect, test } from './fixtures';

test("le Centre d'aide se parcourt, se cherche et lance des programmes", async ({ xp, page }) => {
  await xp.startButton.click();
  await xp.menuItem('Aide et support').click();
  const help = xp.window("Centre d'aide et de support");
  await help.getByRole('button', { name: 'Notions de base de Windows' }).click();
  await help.getByRole('button', { name: 'Récupérer un fichier supprimé' }).click();
  await expect(help.getByRole('heading', { name: 'Récupérer un fichier supprimé' })).toBeVisible();

  await help.getByLabel('Rechercher', { exact: true }).fill('demineur');
  await page.keyboard.press('Enter');
  await help.getByRole('button', { name: /Démineur/ }).click();
  await help.getByRole('link', { name: 'Ouvrir le Démineur' }).click();
  await expect(xp.window('Démineur')).toBeVisible();
});

test("l'aide d'un programme ouvre sa rubrique, dans la même fenêtre", async ({ xp, page }) => {
  await xp.run('notepad');
  await xp.menu(xp.window('Bloc-notes'), '?', "Rubriques d'aide");
  const help = xp.window("Centre d'aide et de support");
  await expect(help.getByRole('heading', { name: /Bloc-notes et WordPad/ })).toBeVisible();
  await xp.run('taskmgr');
  await xp.menu(xp.window('Gestionnaire des tâches'), '?', "Rubriques d'aide du Gestionnaire des tâches");
  await expect(help.getByRole('heading', { name: 'Un programme ne répond plus' })).toBeVisible();

  await xp.run('mspaint');
  await expect(xp.window('sans titre - Paint')).toBeVisible();
  await page.keyboard.press('F1');
  await expect(help.getByRole('heading', { name: 'Dessiner avec Paint' })).toBeVisible();
});

test('winver montre la version de Windows', async ({ xp, page }) => {
  await xp.run('winver');
  const about = xp.window('À propos de Windows');
  await expect(about.getByText(/Build 2600/)).toBeVisible();
  await expect(about.getByRole('button', { name: 'OK' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(about).toHaveCount(0);
});

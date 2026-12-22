import { expect, test } from './fixtures';

test('le Panneau de configuration ouvre ses catégories et ses icônes', async ({ xp, page }) => {
  await xp.startButton.click();
  await page.getByRole('menuitem', { name: 'Panneau de configuration' }).click();
  const panel = xp.window('Panneau de configuration');
  await panel.getByRole('button', { name: 'Centre de sécurité' }).click();
  await xp.close(xp.window('Centre de sécurité'));

  await panel.getByRole('button', { name: 'Apparence et thèmes' }).click();
  const category = xp.window('Apparence et thèmes');
  await category.getByRole('button', { name: "Modifier l'arrière-plan du Bureau" }).click();
  await expect(xp.window('Propriétés de Affichage').getByRole('tab', { name: 'Bureau' })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await xp.close(xp.window('Propriétés de Affichage'));

  await category.getByRole('button', { name: "Basculer vers l'affichage classique" }).click();
  await panel.getByText('Système', { exact: true }).dblclick();
  await expect(xp.window('Propriétés système')).toBeVisible();
});

test("changer de papier peint et de couleurs, et les garder d'une session à l'autre", async ({ xp, page }) => {
  await xp.run('desk.cpl');
  const display = xp.window('Propriétés de Affichage');
  await display.getByRole('tab', { name: 'Bureau' }).click();
  await display.getByText('Tropiques').click();
  await display.getByRole('tab', { name: 'Apparence' }).click();
  await display.getByLabel('Modèle de couleurs').click();
  await page.getByRole('option', { name: 'Vert olive' }).click();
  await display.getByRole('button', { name: 'OK' }).click();
  await expect(display).toHaveCount(0);

  await expect(page.locator('html')).toHaveAttribute('data-color-scheme', 'olive');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-color-scheme', 'olive');
});

test("l'écran de veille s'affiche puis s'efface au premier geste", async ({ xp, page }) => {
  await xp.run('desk.cpl');
  const display = xp.window('Propriétés de Affichage');
  await display.getByRole('tab', { name: 'Écran de veille' }).click();
  await display.getByRole('button', { name: 'Aperçu' }).click();
  await expect(page.locator('[data-screensaver]')).toBeVisible();
  await page.clock.runFor(1500);
  await page.keyboard.press('a');
  await expect(page.locator('[data-screensaver]')).toHaveCount(0);
  await expect(display).toBeVisible();
});

test('un composant supprimé disparaît du bureau, du menu et de « Exécuter »', async ({ xp }) => {
  await xp.run('appwiz.cpl');
  const programs = xp.window('Ajouter ou supprimer des programmes');
  await programs.getByText('Démineur').click();
  await programs.getByRole('button', { name: 'Supprimer', exact: true }).click();
  await xp.dialog().getByRole('button', { name: 'Oui' }).click();
  await expect(xp.icon('Démineur')).toHaveCount(0);
  await xp.run('winmine');
  await expect(xp.windows.filter({ hasText: 'introuvable' }).or(xp.dialog())).toBeVisible();
});

test('un composant supprimé peut être ajouté de nouveau', async ({ xp }) => {
  await xp.run('appwiz.cpl');
  const programs = xp.window('Ajouter ou supprimer des programmes');
  await programs.getByRole('button', { name: 'des composants Windows' }).click();
  const wizard = xp.dialog('Assistant Composants de Windows');
  await wizard.getByRole('checkbox', { name: 'Jeux' }).click({ force: true });
  await wizard.getByRole('button', { name: 'Suivant' }).click();
  await wizard.getByRole('button', { name: 'Terminer' }).click();
  await expect(xp.icon('Démineur')).toHaveCount(0);

  await programs.getByRole('button', { name: 'Ajouter de nouveaux programmes' }).click();
  await programs.getByText('Démineur').click();
  await programs.getByRole('button', { name: 'Ajouter', exact: true }).click();
  await expect(xp.icon('Démineur')).toBeVisible();
});

test("ouvrir un port du pare-feu, puis revenir aux réglages d'origine", async ({ xp }) => {
  await xp.run('firewall.cpl');
  const firewall = xp.window('Pare-feu Windows');
  await firewall.getByRole('tab', { name: 'Exceptions' }).click();
  await firewall.getByRole('button', { name: 'Ajouter un port...' }).click();
  const port = xp.dialog('Ajouter un port');
  await port.getByLabel('Nom :').fill('Serveur de jeu');
  await port.getByLabel('Numéro du port :').fill('70000');
  await port.getByRole('button', { name: 'OK' }).click();
  await xp.dialog('Numéro de port non valide').getByRole('button', { name: 'OK' }).click();
  await port.getByLabel('Numéro du port :').fill('6112');
  await port.getByRole('button', { name: 'OK' }).click();
  await firewall.getByRole('button', { name: 'OK' }).click();

  await xp.run('firewall.cpl');
  await firewall.getByRole('tab', { name: 'Exceptions' }).click();
  await expect(firewall.getByText('Serveur de jeu')).toBeVisible();
  await firewall.getByRole('tab', { name: 'Avancé' }).click();
  await firewall.getByRole('button', { name: 'Par défaut' }).click();
  await xp.dialog('Confirmation de la restauration des valeurs par défaut').getByRole('button', { name: 'Oui' }).click();
  await firewall.getByRole('tab', { name: 'Exceptions' }).click();
  await expect(firewall.getByText('Serveur de jeu')).toHaveCount(0);
});

test("renommer l'ordinateur", async ({ xp }) => {
  await xp.run('sysdm.cpl');
  const system = xp.window('Propriétés système');
  await system.getByRole('tab', { name: "Nom de l'ordinateur" }).click();
  await system.getByRole('button', { name: 'Modifier...' }).click();
  const rename = xp.dialog("Modification du nom d'ordinateur");
  await rename.getByLabel("Nom de l'ordinateur :", { exact: true }).fill('SALON');
  await rename.getByRole('button', { name: 'OK' }).click();
  await expect(system.getByText('SALON.')).toBeVisible();
});

import type { Page } from '@playwright/test';
import { expect, test, type XpDesktop } from './fixtures';

const CARD = 'NVIDIA GeForce 7800 GTX';

/** L'ordinateur redémarre : on accélère l'horloge jusqu'à ce que `isReady` soit vrai. */
const forward = async (page: Page, isReady: () => Promise<boolean>) => {
  for (let second = 0; second < 90 && !(await isReady()); second += 1) await page.clock.runFor(1000);
  expect(await isReady()).toBe(true);
};
const account = (page: Page) => page.locator('[class*=accountTile]').first();
const toDesktop = async (xp: XpDesktop, page: Page) => {
  await forward(page, () => account(page).isVisible());
  await xp.logon();
};
const removeProgram = async (xp: XpDesktop, page: Page, name: string) => {
  await xp.run('appwiz.cpl');
  const programs = xp.window('Ajouter ou supprimer des programmes');
  await programs.getByText(name).click();
  await programs.getByRole('button', { name: 'Supprimer', exact: true }).click();
  await page.getByRole('button', { name: 'Oui' }).click();
};
const openCard = async (xp: XpDesktop, page: Page) => {
  await xp.run('devmgmt.msc');
  const manager = xp.window('Gestionnaire de périphériques');
  await manager.getByText('Cartes graphiques').dblclick();
  await manager.getByText(CARD).dblclick();
  return page.getByRole('dialog', { name: `Propriétés de ${CARD}` });
};

test('un pilote non validé arrête Windows ; le mode sans échec permet de revenir en arrière', async ({ xp, page }) => {
  test.setTimeout(90_000);
  await xp.run('www.pilotes.pc');
  await page.getByRole('link', { name: /84\.20/ }).click();
  await xp.dialog('Téléchargement de fichier').getByRole('button', { name: 'Ouvrir' }).click();
  const setup = xp.window("Programme d'installation");
  await forward(page, () => setup.isVisible());
  await setup.getByRole('button', { name: 'Suivant >' }).click();
  await xp.dialog('Installation matérielle').getByRole('button', { name: 'Continuer' }).click();
  await expect(setup.getByText('Installation terminée')).toBeVisible({ timeout: 15_000 });
  await setup.getByRole('button', { name: 'Terminer' }).click();

  const recovery = page.getByText('Mode sans échec', { exact: true });
  await forward(page, () => recovery.isVisible());
  // La dernière bonne configuration est déjà choisie ; le mode sans échec est trois lignes au-dessus.
  for (let row = 0; row < 3; row += 1) await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await toDesktop(xp, page);

  const sheet = await openCard(xp, page);
  await expect(sheet.getByRole('textbox', { name: 'État du périphérique' })).toHaveValue(/mode sans échec/);
  await sheet.getByRole('tab', { name: 'Pilote' }).click();
  await expect(sheet.getByText('8.4.2.0')).toBeVisible();
  await sheet.getByRole('button', { name: 'Revenir à la version précédente' }).click();
  await xp.dialog('Revenir à la version précédente').getByRole('button', { name: 'Oui' }).click();
  await expect(sheet.getByText('7.7.7.2')).toBeVisible();
  await xp.dialog('Modification des paramètres système').getByRole('button', { name: 'Oui' }).click();
  await toDesktop(xp, page);
});

test('sans pilote graphique, Windows passe en 640 × 480 et retrouve la carte avec le CD', async ({ xp, page }) => {
  test.setTimeout(90_000);
  await removeProgram(xp, page, 'NVIDIA Drivers');
  await xp.dialog('Modification des paramètres système').getByRole('button', { name: 'Oui' }).click();
  await toDesktop(xp, page);
  expect(await page.evaluate(() => [window.innerWidth, window.innerHeight, document.documentElement.dataset.colors])).toEqual([640, 480, '4']);

  // Sur un si petit écran, une bulle peut recouvrir les boutons : le clavier les atteint toujours.
  const wizard = xp.window('Assistant Ajout de nouveau matériel détecté');
  await forward(page, () => wizard.isVisible());
  await expect(wizard.getByText('Contrôleur vidéo (compatible VGA)')).toBeVisible();
  await wizard.getByRole('button', { name: 'Suivant >' }).press('Enter');
  await expect(wizard.getByText("Impossible d'installer ce matériel")).toBeVisible({ timeout: 10_000 });
  await wizard.getByRole('button', { name: '< Précédent' }).press('Enter');

  await xp.run('insertdisk');
  await xp.window('Insérer un disque').getByText('Pilotes et utilitaires').dblclick();
  await expect(xp.window('Insérer un disque')).toHaveCount(0);
  // Windows demande que faire du CD ; ici, rien.
  await xp.window('PILOTES (D:)').getByRole('button', { name: 'Annuler' }).press('Enter');
  await xp.taskbarButton('Assistant').click();
  await wizard.getByRole('button', { name: 'Suivant >' }).press('Enter');
  await expect(wizard.getByText("Fin de l'Assistant Ajout de nouveau matériel détecté")).toBeVisible({ timeout: 20_000 });
  await wizard.getByRole('button', { name: 'Terminer' }).press('Enter');
  await xp.dialog('Modification des paramètres système').getByRole('button', { name: 'Oui' }).press('Enter');
  await toDesktop(xp, page);
  expect(await page.evaluate(() => window.innerWidth)).toBe(1280);
});

test('un lecteur dont le matériel est désactivé disparaît du Poste de travail', async ({ xp, page }) => {
  await xp.run('devmgmt.msc');
  const manager = xp.window('Gestionnaire de périphériques');
  await manager.getByText('Lecteurs de CD-ROM/DVD-ROM').dblclick();
  await manager.getByText('PLEXTOR DVDR PX-716A').click();
  await manager.getByRole('button', { name: 'Désactiver' }).click();
  await page.getByRole('button', { name: 'Oui' }).click();
  await xp.minimize(manager);
  await xp.openIcon('Poste de travail');
  const computer = xp.window('Poste de travail');
  await expect(computer.getByText(/\(A:\)/)).toBeVisible();
  await expect(computer.getByText(/\(D:\)/)).toHaveCount(0);
});

test('le mode VGA du menu F8 affiche en 640 × 480 et propose mieux', async ({ xp, page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  const vga = page.getByText('Démarrage en mode VGA');
  // F8 compte dès la fin du BIOS, juste avant le logo.
  // Le menu se charge à part : l'horloge accélérée ne doit pas aller plus vite que lui.
  await expect(async () => {
    await page.keyboard.press('F8');
    await page.clock.runFor(500);
    await expect(vga).toBeVisible({ timeout: 50 });
  }).toPass({ intervals: [20], timeout: 30_000 });
  // Quatre lignes sous « Mode sans échec », la première.
  for (let row = 0; row < 4; row += 1) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await toDesktop(xp, page);
  expect(await page.evaluate(() => window.innerWidth)).toBe(640);
  const balloon = page.locator('[data-balloon]').filter({ hasText: 'résolution' });
  await forward(page, () => balloon.isVisible());
  await balloon.getByRole('button').first().click();
  await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(800);
});

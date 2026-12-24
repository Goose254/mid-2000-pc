import { expect, test } from './fixtures';

const CARD = 'NVIDIA nForce Networking Controller';

test('le Gestionnaire de périphériques a la barre d’outils et les affichages d’origine', async ({ xp }) => {
  await xp.run('devmgmt.msc');
  const manager = xp.window('Gestionnaire de périphériques');
  const update = manager.getByRole('button', { name: 'Mettre à jour le pilote...' });
  await expect(update).toHaveCount(0);
  await manager.getByText('Cartes réseau').dblclick();
  await manager.getByText(CARD).click();
  await expect(update).toBeEnabled();
  await update.hover();
  await expect(manager.getByText(/Démarre l'Assistant Mise à jour/)).toBeVisible();

  await xp.menu(manager, 'Affichage', 'Ressources par type');
  await manager.getByText("Requête d'interruption (IRQ)").dblclick();
  await expect(manager.getByText('(ISA) \u20074\u2002Port de communication (COM1)')).toBeVisible();
  await xp.menu(manager, 'Affichage', 'Périphériques par connexion');
  await expect(manager.getByText('Système compatible ACPI Microsoft')).toBeVisible();
});

test('les propriétés d’un matériel ont les pages d’origine', async ({ xp, page }) => {
  await xp.run('devmgmt.msc');
  const manager = xp.window('Gestionnaire de périphériques');
  await manager.getByText('Cartes réseau').dblclick();
  await manager.getByText(CARD).dblclick();
  const sheet = page.getByRole('dialog', { name: `Propriétés de ${CARD}` });
  await expect(sheet.getByRole('tab')).toHaveText(['Général', 'Pilote', 'Détails', 'Ressources', "Gestion de l'alimentation"]);
  await expect(sheet.getByText('Bus PCI 0, périphérique 10, fonction 0')).toBeVisible();
  await sheet.getByRole('tab', { name: 'Pilote' }).click();
  await sheet.getByRole('button', { name: 'Détails du pilote...' }).click();
  const files = page.getByRole('dialog', { name: 'Détails des fichiers du pilote' });
  await expect(files.getByText('C:\\WINDOWS\\system32\\DRIVERS\\NVENETFD.sys')).toBeVisible();
  await files.getByRole('button', { name: 'OK' }).click();

  await sheet.getByRole('button', { name: 'Mettre à jour le pilote...' }).click();
  const wizard = xp.window('Assistant Mise à jour du matériel');
  await wizard.getByRole('button', { name: 'Suivant >' }).click();
  await expect(wizard.getByText(/ne peut pas trouver de meilleur logiciel/)).toBeVisible({ timeout: 10_000 });
  await wizard.getByRole('button', { name: 'Terminer' }).click();
});

test('un matériel désinstallé revient après une recherche', async ({ xp, page }) => {
  await xp.run('devmgmt.msc');
  const manager = xp.window('Gestionnaire de périphériques');
  await manager.getByText('Cartes réseau').dblclick();
  await manager.getByText(CARD).click();
  await manager.getByRole('button', { name: 'Désinstaller' }).click();
  await page.getByRole('dialog', { name: 'Confirmation de la suppression du périphérique' }).getByRole('button', { name: 'OK' }).click();
  await expect(manager.getByText('Cartes réseau')).toHaveCount(0);
  await manager.getByRole('button', { name: 'Rechercher les modifications sur le matériel' }).click();
  await expect(manager.getByText('Cartes réseau')).toBeVisible();
});

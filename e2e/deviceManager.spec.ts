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

test('un port série change de numéro et de vitesse, et `mode` le voit', async ({ xp, page }) => {
  await xp.run('devmgmt.msc');
  const manager = xp.window('Gestionnaire de périphériques');
  await manager.getByText('Ports (COM et LPT)').dblclick();
  await manager.getByText('Port de communication (COM1)').dblclick();
  const sheet = xp.dialog('Propriétés de Port de communication (COM1)');
  await sheet.getByRole('tab', { name: 'Paramètres du port' }).click();
  await sheet.getByRole('combobox', { name: 'Bits par seconde :' }).click();
  await page.getByRole('option', { name: '115200' }).click();
  await sheet.getByRole('button', { name: 'Avancé...' }).click();
  const advanced = xp.dialog('Paramètres avancés pour COM1');
  await advanced.getByRole('combobox').click();
  await page.getByRole('option', { name: 'COM3', exact: true }).click();
  await advanced.getByRole('button', { name: 'OK' }).click();
  await sheet.getByRole('button', { name: 'OK' }).click();
  await expect(manager.getByText('Port de communication (COM3)')).toBeVisible();

  await xp.run('cmd');
  const prompt = xp.window('Invite de commandes');
  await expect(prompt).toBeVisible();
  await page.keyboard.type('mode com3');
  await page.keyboard.press('Enter');
  await expect(prompt.getByRole('log')).toContainText(/Baud :\s+115200/);
});

test('une clé USB optimisée pour la performance perd ses derniers fichiers si on l’arrache', async ({ xp, page }) => {
  await xp.run('insertdisk');
  const discs = xp.window('Insérer un disque');
  await discs.getByText('Clé USB').dblclick();
  await xp.run('devmgmt.msc');
  const manager = xp.window('Gestionnaire de périphériques');
  await manager.getByText('Lecteurs de disque', { exact: true }).dblclick();
  await manager.getByText('Generic Flash Disk USB Device').dblclick();
  const sheet = xp.dialog('Propriétés de Generic Flash Disk USB Device');
  await sheet.getByRole('tab', { name: 'Stratégies' }).click();
  await expect(sheet.getByRole('radio', { name: 'Optimiser pour une suppression rapide' })).toBeChecked();
  await sheet.getByText('Optimiser pour la performance').click();
  await sheet.getByRole('button', { name: 'OK' }).click();

  await xp.run('cmd');
  await expect(xp.window('Invite de commandes')).toBeVisible();
  await page.keyboard.type('echo bonjour> e:\\perdu.txt');
  await page.keyboard.press('Enter');
  await xp.run('insertdisk');
  await discs.getByText('Clé USB').click();
  await discs.getByRole('button', { name: 'Éjecter' }).click();
  await expect(page.getByText(/toutes les données pour le fichier E:\\perdu\.txt/)).toBeVisible();
  await expect(manager.getByText('Generic Flash Disk USB Device')).toHaveCount(0);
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

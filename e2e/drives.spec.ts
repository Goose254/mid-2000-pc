import type { Locator } from '@playwright/test';
import { expect, test, type XpDesktop } from './fixtures';

const item = (window: Locator, name: string) => window.locator('[data-itemkey]').filter({ hasText: name });

const openFolder = async (xp: XpDesktop, path: string, title: string): Promise<Locator> => {
  await xp.run(path);
  const window = xp.window(title);
  await expect(window).toBeVisible();
  return window;
};

/** Glisse un disque dans son lecteur, par la boîte « Insérer un disque ». */
const insert = async (xp: XpDesktop, name: string): Promise<void> => {
  await xp.run('insertdisk');
  const window = xp.window('Insérer un disque');
  await window.getByText(name).dblclick();
  await expect(window).toHaveCount(0);
};

test('une disquette neuve se formate, se remplit et s’éjecte', async ({ xp, page }) => {
  await xp.openIcon('Poste de travail');
  const explorer = xp.window('Poste de travail');
  await item(explorer, 'Disquette 3½ (A:)').dblclick();
  await xp.window('Insérer un disque').getByText('Disquette neuve').dblclick();

  const format = xp.window('Formatage Disquette 3½ (A:)');
  await format.getByRole('textbox', { name: 'Nom de volume' }).fill('DEVOIRS');
  await format.getByText('Formatage rapide').click();
  await format.getByRole('button', { name: 'Démarrer' }).click();
  await xp.dialog().getByRole('button', { name: 'OK' }).click();
  await page.clock.runFor(30_000);
  await xp.dialog().getByRole('button', { name: 'OK' }).click();
  await xp.close(format);

  const documents = await openFolder(xp, 'C:\\Mes documents', 'Mes documents');
  await item(documents, 'Bienvenue').click({ button: 'right' });
  await xp.menuItem('Envoyer vers').hover();
  await xp.menuItem('Disquette 3½ (A:)').click();
  await expect(xp.dialog('Copie...')).toBeVisible();
  await page.clock.runFor(10_000);
  await expect(xp.dialog('Copie...')).toHaveCount(0);

  const floppy = await openFolder(xp, 'A:\\', '(A:)');
  await expect(item(floppy, 'Bienvenue')).toBeVisible();
  await xp.close(documents);
  await xp.taskbarButton('Poste de travail').click();
  await item(explorer, '(A:)').click({ button: 'right' });
  await xp.menuItem('Éjecter').click();
  await expect(item(floppy, 'Bienvenue')).toHaveCount(0);
});

test('un CD inscriptible attend ses fichiers puis les grave', async ({ xp, page }) => {
  await insert(xp, 'CD-R (700 Mo)');
  await page.clock.runFor(3000);
  await xp.window('Lecteur CD (D:)').getByRole('button', { name: 'Annuler' }).click();
  const documents = await openFolder(xp, 'C:\\Mes documents', 'Mes documents');
  await item(documents, 'Bienvenue').click({ button: 'right' });
  await xp.menuItem('Envoyer vers').hover();
  await xp.menuItem('Lecteur CD (D:)').click();
  await page.clock.runFor(5000);

  const disc = await openFolder(xp, 'D:\\', '(D:)');
  await expect(disc.getByText('Fichiers prêts à être gravés sur le CD')).toBeVisible();
  await disc.getByText('Graver ces fichiers sur le CD-ROM').click();
  const wizard = xp.window('Assistant Graver un CD');
  await wizard.getByRole('button', { name: 'Suivant >' }).click();
  await page.clock.runFor(40_000);
  await wizard.getByRole('button', { name: 'Terminer' }).click();
  await expect(wizard).toHaveCount(0);
});

test('« Personnaliser ce dossier » change son icône et son modèle', async ({ xp, page }) => {
  await xp.run('C:\\Mes documents');
  const documents = xp.window('Mes documents');
  await xp.menu(documents, 'Fichier', 'Nouveau').catch(() => {});
  await xp.menuItem('Dossier').click();
  await page.keyboard.type('Vacances');
  await page.keyboard.press('Enter');
  const folder = item(documents, 'Vacances');
  const icon = await folder.locator('img').first().getAttribute('src');
  await folder.dblclick();
  const explorer = xp.window('Vacances');
  await xp.menu(explorer, 'Affichage', 'Personnaliser ce dossier...');
  const properties = xp.dialog('Propriétés de Vacances');
  await properties.getByRole('combobox').click();
  await page.getByRole('option', { name: /^Images/ }).click();
  await properties.getByRole('button', { name: "Changer d'icône..." }).click();
  const picker = xp.dialog("Changer d'icône");
  await picker.getByRole('option').nth(5).click();
  await picker.getByRole('button', { name: 'OK' }).click();
  await properties.getByRole('button', { name: 'OK' }).click();
  await expect(explorer.getByText('Gestion des images')).toBeVisible();
  await page.keyboard.press('Backspace');
  await expect(folder).toBeVisible();
  expect(await folder.locator('img').first().getAttribute('src')).not.toBe(icon);
});

test('le bouton droit demande s’il faut copier ou déplacer', async ({ xp, page }) => {
  const documents = await openFolder(xp, 'C:\\Mes documents', 'Mes documents');
  const from = (await item(documents, 'Bienvenue').boundingBox())!;
  const to = (await item(documents, 'Ma musique').boundingBox())!;
  await page.mouse.move(from.x + 20, from.y + 20);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(from.x + 40, from.y + 30, { steps: 3 });
  await page.mouse.move(to.x + 20, to.y + 20, { steps: 6 });
  await page.mouse.up({ button: 'right' });
  await expect(xp.menuItem('Créer les raccourcis ici')).toBeVisible();
  await expect(page.locator('[data-popup] [role=menuitem]:visible')).toHaveCount(4);
  await xp.menuItem('Copier ici').click();
  await expect(item(documents, 'Bienvenue')).toBeVisible();

  // Le même nom une seconde fois : Windows demande avant de remplacer.
  await item(documents, 'Bienvenue').click();
  await page.keyboard.press('Control+c');
  await item(documents, 'Ma musique').dblclick();
  const music = xp.window('Ma musique');
  await page.keyboard.press('Control+v');
  await xp.dialog('Confirmer le remplacement du fichier').getByRole('button', { name: 'Oui', exact: true }).click();
  await expect(item(music, 'Bienvenue')).toHaveCount(1);
});

test('compresser un fichier puis extraire l’archive', async ({ xp, page }) => {
  const documents = await openFolder(xp, 'C:\\Mes documents', 'Mes documents');
  await item(documents, 'Bienvenue').click({ button: 'right' });
  await xp.menuItem('Envoyer vers').hover();
  await xp.menuItem('Dossier compressé').click();
  const archive = documents.locator('[data-itemkey$=".zip"]');
  await archive.click({ button: 'right' });
  await xp.menuItem('Extraire tout...').click();
  const wizard = xp.window('Assistant Extraction');
  await wizard.getByRole('button', { name: 'Suivant >' }).click();
  await wizard.getByRole('button', { name: 'Suivant >' }).click();
  await page.clock.runFor(8000);
  await wizard.getByRole('button', { name: 'Terminer' }).click();
  await expect(item(xp.window('Bienvenue'), 'Bienvenue')).toBeVisible();
});

test('Nouveau > Raccourci sur le Bureau, puis l’assistant de nettoyage le range', async ({ xp, page }) => {
  await page.mouse.click(700, 400, { button: 'right' });
  await xp.menuItem('Nouveau').hover();
  await xp.menuItem('Raccourci').click();
  const wizard = xp.window("Création d'un raccourci");
  await wizard.getByRole('textbox').fill('introuvable.exe');
  await page.keyboard.press('Enter');
  await xp.dialog().getByRole('button', { name: 'OK' }).click();
  await wizard.getByRole('textbox').fill('notepad');
  await page.keyboard.press('Enter');
  await expect(wizard.getByRole('textbox')).toHaveValue('Bloc-notes');
  await page.keyboard.press('Enter');
  await expect(xp.icon('Bloc-notes')).toBeVisible();

  await xp.run('fldrclnr.dll');
  const cleanup = xp.window('Assistant Nettoyage du Bureau');
  await cleanup.getByRole('button', { name: 'Suivant >' }).click();
  await expect(cleanup.getByRole('checkbox', { name: 'Bloc-notes' })).toBeChecked();
  await cleanup.getByRole('button', { name: 'Suivant >' }).click();
  await cleanup.getByRole('button', { name: 'Terminer' }).click();
  await expect(xp.icon('Bloc-notes')).toHaveCount(0);
  await expect(xp.icon('Raccourcis Bureau')).toBeVisible();
});

import type { Locator } from '@playwright/test';
import { expect, test, type XpDesktop } from './fixtures';

const item = (window: Locator, name: string) => window.locator('[data-itemkey]').filter({ hasText: name });

const openFolder = async (xp: XpDesktop, path: string, title: string): Promise<Locator> => {
  await xp.run(path);
  const window = xp.window(title);
  await expect(window).toBeVisible();
  return window;
};

test('F2 ne fait rien sur un lecteur vide, un dossier système ou la Corbeille', async ({ xp, page }) => {
  await xp.openIcon('Poste de travail');
  const explorer = xp.windows.first();

  await item(explorer, 'Lecteur CD (D:)').click();
  await page.keyboard.press('F2');
  await expect(explorer.locator('[data-itemkey] input')).toHaveCount(0);

  await item(explorer, 'Disque local (C:)').dblclick();
  await item(explorer, 'WINDOWS').click();
  await page.keyboard.press('F2');
  await expect(explorer.locator('[data-itemkey] input')).toHaveCount(0);

  await item(explorer, 'Lisez-moi').click();
  await page.keyboard.press('F2');
  await expect(explorer.locator('[data-itemkey] input')).toHaveValue('Lisez-moi');
  await page.keyboard.press('Escape');

  await item(explorer, 'Lisez-moi').click();
  await page.keyboard.press('Delete');
  await xp.dialog().getByRole('button', { name: 'Oui' }).click();
  await xp.openIcon('Corbeille');
  const trash = xp.window('Corbeille');
  await item(trash, 'Lisez-moi').click();
  await page.keyboard.press('F2');
  await expect(trash.locator('[data-itemkey] input')).toHaveCount(0);
  await expect(xp.taskbar).toBeVisible();
});

test('renommer sans l’extension masquée, puis annuler', async ({ xp, page }) => {
  const explorer = await openFolder(xp, 'C:\\Mes documents', 'Mes documents');
  await item(explorer, 'Bienvenue').click();
  await page.keyboard.press('F2');
  await page.keyboard.type('Accueil');
  await page.keyboard.press('Enter');
  await expect(item(explorer, 'Accueil')).toHaveAttribute('data-itemkey', 'C:\\Mes documents\\Accueil.txt');
  await page.keyboard.press('Control+z');
  await expect(item(explorer, 'Bienvenue')).toBeVisible();
});

test('couper dans une fenêtre, coller dans une autre', async ({ xp, page }) => {
  const source = await openFolder(xp, 'C:\\Mes documents', 'Mes documents');
  await item(source, 'Bienvenue').click();
  await page.keyboard.press('Control+x');
  await expect(item(source, 'Bienvenue')).toHaveClass(/dimmed/);

  const target = await openFolder(xp, '"C:\\Program Files"', 'Program Files');
  await page.keyboard.press('Control+v');
  await expect(item(target, 'Bienvenue')).toBeVisible();
  await expect(item(source, 'Bienvenue')).toHaveCount(0);
});

test('glisser un fichier dans un dossier, puis sur le bureau', async ({ xp, page }) => {
  const explorer = await openFolder(xp, 'C:\\Mes documents', 'Mes documents');
  await item(explorer, 'Bienvenue').dragTo(item(explorer, 'Mes images'));
  await expect(item(explorer, 'Bienvenue')).toHaveCount(0);
  await item(explorer, 'Mes images').dblclick();
  const pictures = xp.window('Mes images');
  const from = (await item(pictures, 'Bienvenue').boundingBox())!;
  await page.mouse.move(from.x + 40, from.y + 30);
  await page.mouse.down();
  await page.mouse.move(1100, 500, { steps: 5 });
  await page.mouse.up();
  await expect(xp.icon('Bienvenue')).toBeVisible();
  await expect(item(pictures, 'Bienvenue')).toHaveCount(0);
});

test('Corbeille : détails, suppression définitive et restauration', async ({ xp, page }) => {
  const explorer = await openFolder(xp, 'C:\\', 'Disque local (C:)');
  await item(explorer, 'Lisez-moi').click();
  await page.keyboard.press('Delete');
  await page.keyboard.press('Enter');
  await expect(item(explorer, 'Lisez-moi')).toHaveCount(0);

  await xp.openIcon('Corbeille');
  const trash = xp.window('Corbeille');
  await item(trash, 'Lisez-moi').click();
  await expect(trash.getByText('Emplacement d\'origine : C:\\')).toBeVisible();
  await trash.getByRole('button', { name: 'Restaurer cet élément' }).click();
  await expect(item(explorer, 'Lisez-moi')).toBeVisible();

  await xp.taskbarButton('Disque local (C:)').click();
  await item(explorer, 'Lisez-moi').click();
  await page.keyboard.press('Delete');
  await page.keyboard.press('Enter');
  await xp.taskbarButton('Corbeille').click();
  await item(trash, 'Lisez-moi').click();
  await page.keyboard.press('Delete');
  await expect(xp.dialog()).toContainText('définitivement');
  await page.keyboard.press('Enter');
  await expect(trash.locator('[data-itemkey]')).toHaveCount(0);
});

test('attributs : un fichier caché disparaît, les options le remontrent', async ({ xp, page }) => {
  const explorer = await openFolder(xp, 'C:\\', 'Disque local (C:)');
  await item(explorer, 'Lisez-moi').click();
  await page.keyboard.press('Alt+Enter');
  const properties = xp.dialog('Propriétés de Lisez-moi');
  await properties.getByText('Caché').click();
  await properties.getByRole('button', { name: 'OK' }).click();
  await expect(item(explorer, 'Lisez-moi')).toHaveCount(0);

  await xp.menu(explorer, 'Outils', 'Options des dossiers...');
  const options = xp.dialog('Options des dossiers');
  await options.getByRole('tab', { name: 'Affichage' }).click();
  await options.getByText('Afficher les fichiers et dossiers cachés').click();
  await options.getByText('Masquer les extensions').click();
  await options.getByRole('button', { name: 'Appliquer' }).click();
  await options.getByRole('button', { name: 'Annuler' }).click();
  await expect(item(explorer, 'Lisez-moi.txt')).toHaveClass(/dimmed/);
});

test('dossiers classiques, ouverture par simple clic dans une autre fenêtre', async ({ xp }) => {
  const explorer = await openFolder(xp, 'C:\\', 'Disque local (C:)');
  await xp.menu(explorer, 'Outils', 'Options des dossiers...');
  const options = xp.dialog('Options des dossiers');
  await options.getByText('Utiliser les dossiers classiques').click();
  await options.getByText('dans une fenêtre qui lui est propre').click();
  await options.getByText('Ouvrir les éléments par simple clic').click();
  await options.getByRole('button', { name: 'OK' }).click();
  await expect(explorer.getByText('Autres emplacements')).toHaveCount(0);
  await item(explorer, 'WINDOWS').click();
  await expect(xp.window('WINDOWS')).toBeVisible();
  await expect(explorer).toBeVisible();
});

test('flèches, recherche par lettre et historique', async ({ xp, page }) => {
  const explorer = await openFolder(xp, 'C:\\', 'Disque local (C:)');
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowDown');
  // Deux colonnes : la flèche descend d'une rangée, pas d'un élément.
  await expect(item(explorer, 'Program Files')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('w');
  await expect(item(explorer, 'WINDOWS')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(xp.window('WINDOWS')).toBeVisible();
  await page.keyboard.press('Backspace');
  await expect(xp.window('Disque local (C:)')).toBeVisible();
  await page.keyboard.press('Alt+ArrowLeft');
  await expect(xp.window('WINDOWS')).toBeVisible();
});

test('le clavier déplace un cadre en pointillé, avec ou sans la sélection', async ({ xp, page }) => {
  const explorer = await openFolder(xp, 'C:\\', 'Disque local (C:)');
  // En Mosaïques, le cadre et le fond entourent le nom, le type et la taille.
  const textOf = (label: string) => item(explorer, label).locator('[class*=tileText]');
  await page.keyboard.press('Home');
  await page.keyboard.press('Control+ArrowDown');
  await expect(textOf('Program Files')).toHaveCSS('outline-style', 'dotted');
  await expect(item(explorer, 'Program Files')).toHaveAttribute('aria-selected', 'false');
  await page.keyboard.press('Control+Space');
  await expect(explorer.locator('[role=option][aria-selected=true]')).toHaveCount(2);

  await item(explorer, 'WINDOWS').click();
  await expect(textOf('WINDOWS')).toHaveCSS('outline-style', 'none');
  await expect(textOf('WINDOWS')).toHaveCSS('background-color', 'rgb(49, 106, 197)');
  // Sans le clavier, la sélection reste mais passe au gris.
  await explorer.getByRole('textbox', { name: 'Adresse' }).focus();
  await expect(textOf('WINDOWS')).toHaveCSS('background-color', 'rgb(236, 233, 216)');
});

test('un dossier ouvert puis supprimé ailleurs ramène au dossier parent', async ({ xp, page }) => {
  await openFolder(xp, '"C:\\Program Files\\Accessoires"', 'Accessoires');
  const parent = await openFolder(xp, '"C:\\Program Files"', 'Program Files');
  await item(parent, 'Accessoires').click();
  await page.keyboard.press('Delete');
  await page.keyboard.press('Enter');
  await expect(xp.window('Accessoires')).toHaveCount(0);
  await expect(xp.window('Program Files')).toHaveCount(2);
});

test('raccourci sur le Bureau, arborescence et erreurs d’Exécuter', async ({ xp, page }) => {
  const explorer = await openFolder(xp, 'C:\\Mes documents', 'Mes documents');
  await item(explorer, 'Bienvenue').click({ button: 'right' });
  await xp.menuItem('Envoyer vers').hover();
  await xp.menuItem('Bureau (créer un raccourci)').click();
  await xp.openIcon('Raccourci vers Bienvenue');
  await expect(xp.window('Bienvenue.txt - Bloc-notes')).toBeVisible();
  await xp.close(xp.window('Bienvenue.txt - Bloc-notes'));

  await explorer.getByRole('button', { name: 'Dossiers', exact: true }).click();
  await expect(explorer.locator('[role=treeitem][aria-selected=true]')).toHaveText(/Mes documents/);
  await explorer.getByRole('treeitem', { name: 'WINDOWS' }).click();
  await expect(xp.window('WINDOWS')).toBeVisible();

  await xp.run('inconnu.exe');
  await expect(xp.dialog('inconnu.exe')).toContainText('Windows ne trouve pas');
  await page.keyboard.press('Enter');
  await xp.window('Exécuter').getByRole('textbox').fill('notepad C:\\WINDOWS\\win.ini');
  await page.keyboard.press('Enter');
  await expect(xp.window('win.ini - Bloc-notes')).toBeVisible();
});

import type { Locator } from '@playwright/test';
import { expect, test } from './fixtures';

const items = (window: Locator) => window.locator('[data-itemkey]');

test("l'Assistant Recherche trouve un fichier et ouvre son dossier", async ({ xp }) => {
  await xp.startButton.click();
  await xp.menuItem('Rechercher').click();
  const window = xp.window('Résultats de la recherche');
  await window.getByRole('button', { name: 'Tous les fichiers et tous les dossiers' }).click();
  await window.getByLabel(/nom de fichier/).fill('lisez');
  await window.locator('form').getByRole('button', { name: 'Rechercher' }).click();
  await expect(window.getByText('1 fichier trouvé.')).toBeVisible();
  await expect(items(window)).toHaveCount(1);

  await items(window).first().click({ button: 'right' });
  await xp.menuItem("Ouvrir le dossier contenant l'élément").click();
  await expect(xp.windows.first().locator('[data-itemkey]').filter({ hasText: 'WINDOWS' })).toBeVisible();
});

test('F3 ouvre et referme le volet de recherche', async ({ xp, page }) => {
  await xp.openIcon('Poste de travail');
  const window = xp.windows.first();
  await items(window).first().click();
  await page.keyboard.press('F3');
  await expect(window.getByRole('complementary', { name: 'Assistant Recherche' })).toBeVisible();
  await page.keyboard.press('F3');
  await expect(window.getByRole('complementary', { name: 'Assistant Recherche' })).toHaveCount(0);
});

test('un second clic lent sur le nom renomme, un double-clic ouvre', async ({ xp, page }) => {
  await xp.run('C:\\');
  const window = xp.windows.first();
  const name = items(window).filter({ hasText: 'Lisez-moi' }).locator('[data-item-name]');
  await name.click();
  await page.waitForTimeout(700);
  await expect(window.locator('[data-itemkey] input')).toHaveCount(0);
  await name.click();
  await expect(window.locator('[data-itemkey] input')).toHaveValue('Lisez-moi');
  await page.keyboard.press('Escape');

  await name.dblclick();
  await expect(xp.windows).toHaveCount(2);
  await page.waitForTimeout(700);
  await expect(window.locator('[data-itemkey] input')).toHaveCount(0);
});

test('les colonnes de la vue Détails se redimensionnent', async ({ xp, page }) => {
  await xp.run('C:\\');
  const window = xp.windows.first();
  await xp.menu(window, 'Affichage', 'Détails');
  const header = window.locator('th').first();
  const before = (await header.boundingBox())!;
  await page.mouse.move(before.x + before.width - 3, before.y + 8);
  await page.mouse.down();
  await page.mouse.move(before.x + before.width + 57, before.y + 8, { steps: 4 });
  await page.mouse.up();
  expect((await header.boundingBox())!.width).toBeCloseTo(before.width + 60, 0);

  await window.locator('[data-column-edge="name"]').dblclick();
  const fitted = (await header.boundingBox())!.width;
  expect(fitted).toBeLessThan(before.width);
  // Le tri n'a pas changé : le bord n'est pas l'en-tête.
  await expect(header).toHaveAttribute('aria-sort', 'ascending');
});

test('« Mes documents récents » rouvre un document', async ({ xp }) => {
  await xp.run('C:\\Lisez-moi.txt');
  const notepad = xp.window('Lisez-moi.txt - Bloc-notes');
  await expect(notepad).toBeVisible();
  await xp.close(notepad);
  await xp.startButton.click();
  await xp.menuItem('Mes documents récents').hover();
  await xp.menuItem('Lisez-moi.txt').click();
  await expect(notepad).toBeVisible();

  await xp.startButton.click();
  await xp.menuItem('Mes documents récents').hover();
  await xp.menuItem('Effacer la liste').click();
  await xp.startButton.click();
  await xp.menuItem('Mes documents récents').hover();
  await expect(xp.menuItem('(Vide)')).toBeVisible();
});

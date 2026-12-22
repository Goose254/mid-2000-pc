import { expect, test } from './fixtures';

test('un menu se ferme au choix, au clic ailleurs et avec Échap', async ({ xp, page }) => {
  await xp.openIcon('Démineur');
  const game = xp.window('Démineur');
  const menuButton = game.locator('[data-menu-button]').first();
  const openMenu = page.locator('[data-popup] [role=menu]');

  await menuButton.click();
  await expect(openMenu.first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(openMenu).toHaveCount(0);

  await menuButton.click();
  await page.mouse.click(1000, 500);
  await expect(openMenu).toHaveCount(0);

  await menuButton.click();
  await xp.menuItem('Nouvelle partie').click();
  await expect(openMenu).toHaveCount(0);
});

test("les menus restent entiers à l'écran", async ({ xp, page }) => {
  await page.mouse.click(1270, 760, { button: 'right' });
  await xp.menuItem('Nouveau').hover();
  await expect(xp.menuItem('Document texte')).toBeVisible();

  for (const menu of await page.locator('[data-popup] [role=menu]:visible').all()) {
    const box = (await menu.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(1280);
    expect(box.y + box.height).toBeLessThanOrEqual(800);
  }
});

test('le menu Démarrer se parcourt au clavier', async ({ xp, page }) => {
  await xp.startButton.click();
  await expect(xp.menuItem('Internet')).toBeVisible();
  for (const [label, width] of [['Internet', 32], ['Mes images', 24], ['Ma musique', 24], ['Poste de travail', 24], ['Configurer les programmes par défaut', 24], ['Exécuter...', 24]] as const) {
    expect(await xp.menuItem(label).locator('img').first().boundingBox(), label).toMatchObject({ width, height: width });
  }
  await page.keyboard.press('b');
  await expect(xp.window('Bloc-notes')).toBeVisible();
  await expect(xp.menuItem('Internet')).toHaveCount(0);

  await xp.startButton.click();
  await xp.menuItem('Tous les programmes').hover();
  await xp.menuItem('Jeux').hover();
  await xp.menuItem('Démineur').last().click();
  await expect(xp.window('Démineur')).toBeVisible();
});

test("Échap referme « Arrêter l'ordinateur »", async ({ xp, page }) => {
  await xp.startButton.click();
  await page.getByRole('button', { name: "Arrêter l'ordinateur" }).click();
  await expect(xp.dialog("Arrêter l'ordinateur")).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(xp.dialog("Arrêter l'ordinateur")).toHaveCount(0);
});

test('les boutons de la barre des tâches rétrécissent au lieu de déborder', async ({ xp, page }) => {
  for (let count = 1; count <= 12; count += 1) {
    await xp.run('notepad');
    await expect(xp.windows).toHaveCount(count);
  }
  await xp.taskbar.click({ button: 'right', position: { x: 1000, y: 4 } });
  await xp.menuItem('Propriétés').click();
  await page.getByLabel('Grouper les boutons similaires').uncheck({ force: true });
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await expect(page.locator('[data-taskbar-button]')).toHaveCount(12);

  const last = (await page.locator('[data-taskbar-button]').last().boundingBox())!;
  const bar = (await xp.taskbar.boundingBox())!;
  expect(last.x + last.width).toBeLessThan(bar.width - 40);
  expect(last.y).toBeGreaterThanOrEqual(bar.y);
});

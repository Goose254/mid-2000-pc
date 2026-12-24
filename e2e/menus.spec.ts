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

test('le menu Démarrer suit les marges du thème', async ({ xp, page }) => {
  await xp.startButton.click();
  const box = async (label: string) => (await xp.menuItem(label).boundingBox())!;
  const [menu, item, more] = [(await page.locator('[class*=_startMenu_]').first().boundingBox())!, await box('Bloc-notes'), await box('Tous les programmes')];
  expect(item.x - menu.x).toBe(8);
  // Le pied (41), la marge basse (6), le bouton (24) et cinq pixels jusqu'au trait.
  expect(menu.y + menu.height - more.y - more.height).toBe(47);
  expect(more).toMatchObject({ x: item.x, height: 24 });
  const separator = (await page.locator('[class*=startMenuMore] > :first-child').boundingBox())!;
  expect(more.y - (separator.y + 5)).toBe(5);
});

test('le clic droit agit sur le menu Démarrer, et ça dure', async ({ xp, page }) => {
  const column = page.locator('[class*=startMenuPrograms] > [role=menuitem] > [class*=_label_]');
  const rightClick = (label: string) => xp.menuItem(label).first().click({ button: 'right' });

  // Le menu contextuel laisse le menu Démarrer ouvert ; Échap ne ferme que lui.
  await xp.startButton.click();
  await rightClick('Calculatrice');
  await expect(xp.menuItem('Exécuter en tant que...')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(xp.menuItem('Exécuter en tant que...')).toHaveCount(0);
  await expect(xp.menuItem('Tous les programmes')).toBeVisible();

  // Une commande ferme les deux.
  await rightClick('Calculatrice');
  await xp.menuItem('Ajouter au menu Démarrer').click();
  await expect(xp.menuItem('Tous les programmes')).toHaveCount(0);
  await xp.startButton.click();
  await expect(column.nth(2)).toHaveText('Calculatrice');
  await rightClick('Bloc-notes');
  await xp.menuItem('Supprimer de cette liste').click();

  // Le sous-menu reste déroulé sous le menu contextuel.
  const games = page.locator('[role=menuitem]:has(> [class*=_label_]:text-is("Jeux")) > [role=menu] > [role=menuitem]');
  const openGames = async () => {
    await xp.startButton.click();
    await xp.menuItem('Tous les programmes').hover();
    await xp.menuItem('Jeux').hover();
    await expect(games.first()).toBeVisible();
  };
  await openGames();
  await games.last().click({ button: 'right' });
  await expect(games.first()).toBeVisible();
  await xp.menuItem('Trier par nom').click();
  await openGames();
  await games.filter({ hasText: 'Spider' }).click({ button: 'right' });
  await xp.menuItem('Supprimer').click();
  await page.getByRole('button', { name: 'Oui', exact: true }).click();

  // L'enregistrement du disque est différé.
  await page.waitForTimeout(1000);
  await xp.boot();
  await openGames();
  const names = await games.locator('> [class*=_label_]').allTextContents();
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'fr')));
  expect(names).toContain('Démineur');
  expect(names.join()).not.toContain('Spider');
  await expect(column.nth(2)).toHaveText('Calculatrice');
  await expect(column.filter({ hasText: 'Bloc-notes' })).toHaveCount(0);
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

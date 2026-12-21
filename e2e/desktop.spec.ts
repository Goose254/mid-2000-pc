import { expect, test } from './fixtures';

test('créer, renommer puis supprimer un dossier du bureau', async ({ xp, page }) => {
  await page.mouse.click(600, 300, { button: 'right' });
  await xp.menuItem('Nouveau').hover();
  await xp.menuItem('Dossier').click();
  await page.keyboard.type('Vacances');
  await page.keyboard.press('Enter');
  await expect(xp.icon('Vacances')).toBeVisible();

  // Les fichiers du bureau sont ceux du dossier Bureau.
  await page.keyboard.press('Enter');
  await expect(xp.window('Vacances')).toBeVisible();
  await xp.close(xp.window('Vacances'));

  await xp.icon('Vacances').click();
  await page.keyboard.press('Delete');
  await page.keyboard.press('Enter');
  await expect(xp.icon('Vacances')).toHaveCount(0);

  await xp.icon('Corbeille').click({ button: 'right' });
  await xp.menuItem('Vider la Corbeille').click();
  await xp.dialog().getByRole('button', { name: 'Oui' }).click();
  await xp.icon('Corbeille').click({ button: 'right' });
  await expect(xp.menuItem('Vider la Corbeille')).toHaveAttribute('aria-disabled', 'true');
});

test('sélection au rectangle, déplacement et position conservée', async ({ xp, page }) => {
  const { mouse } = page;
  await mouse.move(300, 5);
  await mouse.down();
  await mouse.move(20, 180, { steps: 4 });
  await mouse.up();
  await expect(page.locator('[data-icon-id][aria-selected=true]')).toHaveCount(3);

  const before = (await xp.icon('Mes documents').boundingBox())!;
  await mouse.move(before.x + 45, before.y + 20);
  await mouse.down();
  await mouse.move(before.x + 45 + 94 * 4, before.y + 20, { steps: 6 });
  await mouse.up();
  await expect.poll(async () => (await xp.icon('Corbeille').boundingBox())!.x).toBe(before.x + 94 * 4);
  const saved = await page.evaluate(() => localStorage.getItem('desktop-icon-positions-v1'));
  expect(JSON.parse(saved!)['recycle-bin']).toEqual({ col: 4, row: 2 });
});

test('le clavier parcourt et ouvre les icônes', async ({ xp, page }) => {
  await xp.icon('Poste de travail').click();
  await page.keyboard.press('ArrowDown');
  await expect(xp.icon('Mes documents')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('d');
  await expect(xp.icon('Démineur')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(xp.window('Démineur')).toBeVisible();
});

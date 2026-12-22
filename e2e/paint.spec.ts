import { expect, test } from './fixtures';

test("dessiner, enregistrer, revoir dans l'aperçu et poser en papier peint", async ({ xp, page }) => {
  await xp.run('mspaint');
  const paint = xp.window('Paint');
  const sheet = paint.locator('[data-paint-canvas]');
  await paint.getByRole('button', { name: 'Rectangle', exact: true }).click();
  const box = (await sheet.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 120, box.y + 90, { steps: 4 });
  await page.mouse.up();

  await xp.menu(paint, 'Fichier', 'Définir comme arrière-plan (centré)');
  const save = xp.dialog('Enregistrer sous');
  await save.getByRole('textbox').fill('cadre');
  await page.keyboard.press('Enter');
  await expect(xp.window('cadre.bmp - Paint')).toBeVisible();
  await expect(page.locator('[style*="data:image/png"]').first()).toBeAttached();
  await xp.close(xp.window('cadre.bmp - Paint'));
  await expect(xp.windows).toHaveCount(0);

  await xp.run('"C:\\Mes documents\\Mes images"');
  await xp.window('Mes images').getByText('cadre').dblclick();
  const viewer = xp.window('cadre.bmp - Aperçu des images');
  await expect(viewer.getByRole('img', { name: 'cadre.bmp' })).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(xp.window('Collines.jpg')).toBeVisible();
});

test('quitter Paint sans enregistrer demande confirmation', async ({ xp, page }) => {
  await xp.run('mspaint');
  const paint = xp.window('Paint');
  await paint.locator('[data-paint-canvas]').click({ position: { x: 30, y: 30 } });
  await xp.close(paint);
  await xp.dialog('Paint').getByRole('button', { name: 'Annuler' }).click();
  await expect(paint).toBeVisible();
  await page.keyboard.press('Control+z');
  await xp.close(paint);
  await xp.dialog('Paint').getByRole('button', { name: 'Non' }).click();
  await expect(paint).toHaveCount(0);
});

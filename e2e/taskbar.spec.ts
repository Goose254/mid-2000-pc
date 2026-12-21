import { expect, test } from './fixtures';

test('les fenêtres semblables se groupent quand la place manque', async ({ xp, page }) => {
  for (let count = 1; count <= 12; count += 1) {
    await xp.run('notepad');
    await expect(xp.windows).toHaveCount(count);
  }
  await expect(page.locator('[data-taskbar-button]')).toHaveCount(0);
  await xp.taskbar.getByRole('button', { name: /Bloc-notes/ }).click({ button: 'right' });
  await xp.menuItem('Réduire le groupe').click();
  await expect(xp.windows.first()).toBeHidden();
});

test('« Afficher le Bureau » réduit tout, puis rend les fenêtres', async ({ xp, page }) => {
  await xp.run('notepad');
  await xp.run('calc');
  const notepad = xp.window('Bloc-notes');
  await expect(xp.windows).toHaveCount(2);
  const showDesktop = page.getByRole('button', { name: 'Afficher le Bureau' });
  await showDesktop.click();
  await expect(notepad).toBeHidden();
  await showDesktop.click();
  await expect(notepad).toBeVisible();
});

test('la mosaïque range les fenêtres côte à côte', async ({ xp }) => {
  await xp.run('notepad');
  await expect(xp.windows).toHaveCount(1);
  await xp.run('control');
  await expect(xp.windows).toHaveCount(2);
  await xp.taskbar.click({ button: 'right', position: { x: 1000, y: 4 } });
  await xp.menuItem('Mosaïque verticale').click();
  await expect
    .poll(async () => {
      const boxes = await Promise.all((await xp.windows.all()).map((window) => window.boundingBox()));
      return boxes.map((box) => Math.round(box!.width));
    })
    .toEqual([640, 640]);
});

test("changer d'utilisateur garde les programmes ouverts", async ({ xp, page }) => {
  await xp.run('notepad');
  await xp.window('Bloc-notes').locator('textarea').fill('toujours là');
  await xp.startButton.click();
  await page.getByRole('button', { name: 'Fermer la session' }).click();
  await page.getByRole('button', { name: "Changer d'utilisateur" }).click();
  await expect(page.getByText("1 programme en cours d'exécution")).toBeVisible();
  await xp.logon();
  await expect(xp.window('Bloc-notes').locator('textarea')).toHaveValue('toujours là');
});

test('le volume se coupe depuis la zone de notification', async ({ xp, page }) => {
  await xp.taskbar.getByRole('button', { name: 'Volume' }).click();
  await page.getByLabel('Muet').check({ force: true });
  await page.keyboard.press('Escape');
  await xp.taskbar.getByRole('button', { name: /Volume/ }).click();
  await expect(page.getByLabel('Muet')).toBeChecked();
});

import { expect, test } from './fixtures';

test('Album : montre ce que copie le Bloc-notes, garde les pages, ne demande rien à l’ouverture', async ({ xp, page }) => {
  await page.evaluate(() => {
    const reads: string[] = [];
    Object.assign(window, { clipboardReads: reads });
    for (const name of ['read', 'readText'] as const) {
      Object.defineProperty(navigator.clipboard, name, {
        value: () => {
          reads.push(name);
          return Promise.reject(new Error('refusé'));
        },
      });
    }
  });
  await xp.run('clipbrd');
  const window = xp.window("Gestionnaire de l'Album");
  await expect(window.getByRole('group', { name: 'Album local' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { clipboardReads: string[] }).clipboardReads)).toEqual([]);

  await xp.run('notepad');
  await expect(xp.window('Bloc-notes').locator('textarea')).toBeFocused();
  await page.keyboard.type('pain, disquettes');
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Control+c');
  await xp.taskbarButton("Gestionnaire de l'Album").click();
  await expect(window.getByRole('group', { name: 'Presse-papiers' })).toContainText('pain, disquettes');

  await window.getByRole('button', { name: 'Coller', exact: true }).click();
  await page.keyboard.type('a=b');
  await page.keyboard.press('Enter');
  await expect(xp.dialog("Gestionnaire de l'Album")).toContainText('signe égal');
  await page.keyboard.press('Enter');
  await xp.dialog('Coller').getByRole('textbox').fill('Courses');
  await page.keyboard.press('Enter');
  await expect(window.getByRole('option', { name: 'Courses' })).toBeVisible();

  // Rouvert, l'Album a gardé sa page.
  await xp.titleBar(window).getByRole('button', { name: 'Fermer' }).click();
  await xp.run('clipbrd');
  await window.getByRole('option', { name: 'Courses' }).dblclick();
  await expect(window.getByRole('group', { name: 'Album local' })).toContainText('pain, disquettes');
  await page.keyboard.press('Delete');
  await xp.dialog('Supprimer').getByRole('button', { name: 'OK' }).click();
  await expect(window).toContainText('0 pages');
});

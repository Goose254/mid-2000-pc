import { expect, test } from './fixtures';

test("fermer un texte modifié propose de l'enregistrer", async ({ xp, page }) => {
  await xp.run('notepad');
  const notepad = xp.window('Bloc-notes');
  await expect(notepad.locator('textarea')).toBeFocused();
  await page.keyboard.type('Bonjour');

  await xp.close(notepad);
  await page.keyboard.press('Escape');
  await expect(notepad).toBeVisible();
  // Le curseur est resté dans le texte.
  await page.keyboard.type(' toi');
  await expect(notepad.locator('textarea')).toHaveValue('Bonjour toi');

  await xp.close(notepad);
  await xp.dialog().getByRole('button', { name: 'Oui' }).click();
  await page.keyboard.type('essai');
  await page.keyboard.press('Enter');
  await expect(xp.windows).toHaveCount(0);

  await xp.openIcon('Mes documents');
  await page.locator('[data-itemkey]').filter({ hasText: 'essai' }).dblclick();
  await expect(xp.window('essai.txt').locator('textarea')).toHaveValue('Bonjour toi');
});

test("fermer la session s'arrête à un texte non enregistré", async ({ xp, page }) => {
  await xp.run('notepad');
  await expect(xp.window('Bloc-notes').locator('textarea')).toBeFocused();
  await page.keyboard.type('brouillon');
  await xp.logOff();
  await xp.dialog('Bloc-notes').getByRole('button', { name: 'Annuler' }).click();
  await expect(xp.window('Bloc-notes').locator('textarea')).toHaveValue('brouillon');
});

test('ouvrir, rechercher et remplacer', async ({ xp, page }) => {
  await xp.run('notepad');
  await expect(xp.window('Bloc-notes').locator('textarea')).toBeFocused();
  await page.keyboard.press('Control+o');
  await xp.dialog('Ouvrir').getByRole('option', { name: 'Bienvenue' }).dblclick();
  const area = xp.window('Bienvenue.txt').locator('textarea');
  await expect(area).toBeVisible();

  await page.keyboard.press('Control+n');
  const text = xp.window('Sans titre').locator('textarea');
  await page.keyboard.type('un deux un');
  await page.keyboard.press('Control+h');
  await page.keyboard.type('un');
  await page.keyboard.press('Tab');
  await page.keyboard.type('trois');
  await xp.dialog('Remplacer').getByRole('button', { name: 'Remplacer tout' }).click();
  await expect(text).toHaveValue('trois deux trois');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+z');
  await expect(text).toHaveValue('un deux un');
});

test("la fin d'une ligne cachée par l'ascenseur vertical s'atteint en défilant", async ({ xp }) => {
  await xp.run('notepad');
  const notepad = xp.window('Bloc-notes');
  const text = notepad.locator('textarea');
  await expect(text).toBeFocused();
  const horizontal = notepad.locator('xp-scrollbar[data-axis=x]');
  await text.fill('court');
  await expect(horizontal).toHaveAttribute('data-off');

  // La dernière lettre tombe sous l'ascenseur, sans dépasser la fenêtre.
  const width = await text.evaluate((element: HTMLTextAreaElement) => {
    const pen = document.createElement('canvas').getContext('2d')!;
    pen.font = getComputedStyle(element).font;
    return pen.measureText('m').width;
  });
  const left = (await text.boundingBox())!.x;
  const bar = (await notepad.locator('xp-scrollbar[data-axis=y]').boundingBox())!;
  const letters = Math.floor((bar.x + bar.width - left - 4) / width);
  expect(left + 2 + letters * width).toBeGreaterThan(bar.x + 1);
  await text.fill('m'.repeat(letters));

  await expect(horizontal).not.toHaveAttribute('data-off');
  await text.evaluate((element) => element.scrollTo(element.scrollWidth, 0));
  const end = await text.evaluate((element) => element.scrollLeft);
  expect(left + 2 + letters * width - end).toBeLessThanOrEqual(bar.x + 1);
});

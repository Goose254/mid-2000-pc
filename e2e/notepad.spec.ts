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
  await xp.startButton.click();
  await page.getByRole('button', { name: 'Fermer la session' }).click();
  await xp.dialog('Bloc-notes').getByRole('button', { name: 'Annuler' }).click();
  await expect(xp.window('Bloc-notes').locator('textarea')).toHaveValue('brouillon');
});

test('ouvrir, rechercher et remplacer', async ({ xp, page }) => {
  await xp.run('notepad');
  await expect(xp.window('Bloc-notes').locator('textarea')).toBeFocused();
  await page.keyboard.press('Control+o');
  await xp.dialog('Ouvrir').getByRole('option', { name: 'Bienvenue.txt' }).dblclick();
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

import { expect, test } from './fixtures';

test('mettre en forme, enregistrer en RTF et rouvrir', async ({ xp, page }) => {
  await xp.run('wordpad');
  const wordpad = xp.window('WordPad');
  const text = wordpad.getByRole('textbox', { name: 'Document' });
  await wordpad.getByRole('button', { name: 'Centrer' }).click();
  await wordpad.getByRole('button', { name: 'Gras' }).click();
  await wordpad.getByRole('combobox', { name: 'Taille de la police' }).click();
  await page.getByRole('option', { name: '24', exact: true }).click();
  await page.keyboard.type('Titre');
  await page.keyboard.press('Enter');
  await wordpad.getByRole('button', { name: 'Gras' }).click();
  await wordpad.getByRole('button', { name: 'Aligner à gauche' }).click();
  await wordpad.getByRole('button', { name: 'Puces' }).click();
  await page.keyboard.type('pain');
  await page.keyboard.press('Enter');
  await page.keyboard.type('lait');
  await expect(text.locator('li')).toHaveCount(2);

  await page.keyboard.press('Control+s');
  const dialog = xp.dialog('Enregistrer sous');
  await dialog.getByRole('textbox').first().fill('courses');
  await dialog.getByRole('button', { name: 'Enregistrer' }).click();
  await xp.close(xp.window('courses.rtf'));

  await xp.run('"C:\\Mes documents\\courses.rtf"');
  const saved = xp.window('courses.rtf').getByRole('textbox', { name: 'courses.rtf' });
  await expect(saved.locator('li')).toHaveText(['pain', 'lait']);
  const title = saved.getByText('Titre');
  await expect(title).toHaveCSS('font-weight', '700');
  await expect(title).toHaveCSS('font-size', '32px');
  await expect(title).toHaveCSS('text-align', 'center');
  await expect(saved.getByText('pain')).not.toHaveCSS('font-weight', '700');
});

test('remplacer partout, puis renoncer à enregistrer', async ({ xp, page }) => {
  await xp.run('wordpad');
  const wordpad = xp.window('WordPad');
  await expect(wordpad.getByRole('textbox', { name: 'Document' })).toBeFocused();
  await page.keyboard.type('un chat, deux chats, trois Chats');
  await page.keyboard.press('Control+h');
  const dialog = xp.dialog('Remplacer');
  await dialog.getByRole('textbox').first().fill('chat');
  await dialog.getByRole('textbox').last().fill('chien');
  await dialog.getByRole('button', { name: 'Remplacer tout' }).click();
  await expect(wordpad.getByRole('textbox', { name: 'Document' })).toHaveText('un chien, deux chiens, trois chiens');
  await dialog.getByRole('button', { name: 'Annuler' }).click();
  await xp.menu(wordpad, 'Fichier', 'Quitter');
  await xp.dialog('WordPad').getByRole('button', { name: 'Non' }).click();
  await expect(wordpad).toHaveCount(0);
});

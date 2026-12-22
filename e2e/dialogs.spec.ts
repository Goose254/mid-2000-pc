import { expect, test } from './fixtures';

test('« Couleurs » compose une couleur, la garde et la donne à Paint', async ({ xp, page }) => {
  await xp.run('mspaint');
  await xp.menu(xp.window('Paint'), 'Couleurs', 'Modifier les couleurs...');
  const dialog = page.getByRole('dialog', { name: 'Couleurs' });
  await dialog.getByRole('button', { name: /^Définir/ }).click();
  await dialog.getByLabel('Rouge :').fill('255');
  await dialog.getByLabel('Vert :').fill('128');
  await expect(dialog.getByLabel('Teinte :')).toHaveValue('20');
  await dialog.getByRole('button', { name: /^Ajouter/ }).click();
  await expect(dialog.getByRole('button', { name: '#ff8000' })).toHaveCount(2);
  await dialog.getByRole('button', { name: 'OK' }).click();
  await expect(dialog).toHaveCount(0);
});

test('« Ouvrir » mène aux grands lieux et revient en arrière', async ({ xp, page }) => {
  await xp.run('notepad');
  await xp.menu(xp.window('Bloc-notes'), 'Fichier', 'Ouvrir...');
  const dialog = page.getByRole('dialog', { name: 'Ouvrir' });
  await dialog.getByRole('button', { name: 'Poste de travail' }).click();
  await dialog.getByText('Disque local (C:)').last().dblclick();
  await expect(dialog.getByRole('option', { name: 'WINDOWS' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Aller au dernier dossier visité' }).click();
  await dialog.getByRole('button', { name: 'Aller au dernier dossier visité' }).click();
  await expect(dialog.getByRole('option', { name: 'Bienvenue' })).toBeVisible();
});

test("« Police » choisit au clavier et l'applique", async ({ xp, page }) => {
  await xp.run('notepad');
  const notepad = xp.window('Bloc-notes');
  await xp.menu(notepad, 'Format', 'Police...');
  const dialog = page.getByRole('dialog', { name: 'Police' });
  await dialog.getByRole('textbox', { name: 'Police :', exact: true }).fill('Tahoma');
  await dialog.getByRole('textbox', { name: 'Taille :' }).press('ArrowDown');
  await dialog.getByRole('button', { name: 'OK' }).click();
  await expect(notepad.getByRole('textbox')).toHaveCSS('font-family', /Tahoma/);
});

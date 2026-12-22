import { expect, test } from './fixtures';

test('Bureau à distance : un nom inconnu échoue, l’ordinateur du salon répond', async ({ xp, page }) => {
  await xp.run('mstsc');
  const window = xp.window('Connexion Bureau à distance');
  const address = window.getByRole('textbox', { name: 'Ordinateur' });
  await address.fill('inconnu');
  await page.keyboard.press('Enter');
  const failure = xp.dialog('Bureau à distance déconnecté');
  await expect(failure).toContainText('est introuvable', { timeout: 8000 });
  await failure.getByRole('button', { name: 'Fermer' }).last().click();

  await address.fill('salon');
  await page.keyboard.press('Enter');
  const logon = xp.dialog('Ouverture de session Windows');
  await expect(logon).toBeVisible({ timeout: 8000 });
  await page.keyboard.type('secret');
  await page.keyboard.press('Enter');
  await expect(xp.dialog("Message d'ouverture de session")).toContainText('mot de passe');
  await page.keyboard.press('Enter');

  await page.getByRole('toolbar', { name: 'Barre de connexion' }).getByRole('button', { name: 'Fermer' }).click();
  await xp.dialog("Déconnexion d'une session Windows").getByRole('button', { name: 'OK' }).click();
  await expect(xp.windows).toHaveCount(0);
});

test('Bureau à distance : enregistrer puis rouvrir un fichier .rdp', async ({ xp, page }) => {
  await xp.run('mstsc');
  const window = xp.window('Connexion Bureau à distance');
  await window.getByRole('button', { name: 'Options >>' }).click();
  await window.getByRole('textbox', { name: 'Ordinateur' }).fill('salon');
  await window.getByRole('tab', { name: 'Avancé' }).click();
  await window.getByText('Arrière-plan du Bureau').click();
  await window.getByRole('tab', { name: 'Général' }).click();
  await window.getByRole('button', { name: 'Enregistrer sous...' }).click();
  await page.keyboard.press('Enter');
  await window.getByRole('textbox', { name: 'Ordinateur' }).fill('autre');

  await window.getByRole('button', { name: 'Ouvrir...' }).click();
  await xp.dialog('Ouvrir').getByText('salon.rdp').dblclick();
  await expect(window.getByRole('textbox', { name: 'Ordinateur' })).toHaveValue('salon');
  await window.getByRole('tab', { name: 'Avancé' }).click();
  await expect(window.getByRole('checkbox', { name: 'Arrière-plan du Bureau' })).toBeChecked();
});

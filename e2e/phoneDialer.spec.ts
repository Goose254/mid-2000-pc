import { expect, test } from './fixtures';

test('Numéroteur : composer au clavier à touches, un contact décroche, le journal le note', async ({ xp, page }) => {
  await xp.run('dialer');
  const window = xp.window('Numéroteur téléphonique');
  await window.getByRole('button', { name: 'Numéroter', exact: true }).click();
  const dial = xp.dialog('Numéroter');
  for (const digit of '0123456789') await dial.locator(`button[title^="${digit}"]`).click();
  await expect(dial.getByRole('textbox')).toHaveValue('0123456789');
  await page.keyboard.press('Enter');

  const call = xp.window('appel en cours');
  await expect(call.getByRole('status')).toContainText('Sonnerie', { timeout: 8000 });
  await expect(call.getByRole('status')).toContainText('partie en réseau', { timeout: 12000 });
  await call.getByRole('button', { name: 'Déconnecter' }).click();
  await expect(call.getByRole('status')).toContainText('Déconnecté');
  await call.getByRole('button', { name: 'Fermer' }).last().click();

  await window.getByRole('button', { name: 'Affichage' }).click();
  await page.getByText('Journal des appels...').click();
  await expect(xp.window('Bloc-notes').locator('textarea')).toHaveValue(/Sortant\tKévin\t0123456789\tConnecté/);
});

test('Numéroteur : sa question n’empêche pas Windows de s’arrêter', async ({ xp, page }) => {
  await xp.run('dialer');
  await expect(xp.window('Numéroteur téléphonique')).toBeVisible();
  await xp.startButton.click();
  await page.getByRole('button', { name: "Arrêter l'ordinateur" }).click();
  await xp.dialog("Arrêter l'ordinateur").getByRole('button', { name: 'Arrêter', exact: true }).click();
  await xp.dialog('Confirmation de sortie du Numéroteur téléphonique').getByRole('button', { name: 'Oui' }).click();
  await expect(xp.window('Numéroteur téléphonique')).toHaveCount(0);
  await expect(xp.startButton).toHaveCount(0, { timeout: 15000 });
});

test('Numéroteur : numérotation rapide, puis masqué près de l’horloge', async ({ xp, page }) => {
  await xp.run('dialer');
  const window = xp.window('Numéroteur téléphonique');
  await window.getByRole('button', { name: 'Edition' }).click();
  await page.getByText('Liste de numérotation rapide...', { exact: true }).click();
  const list = xp.dialog('Modifier la liste de numérotation rapide');
  for (const [name, number] of [
    ['Pizza', '01 40 00 00 00'],
    ['Horloge', '3699'],
  ]) {
    await list.getByRole('button', { name: 'Ajouter...' }).click();
    await page.keyboard.type(name);
    await page.keyboard.press('Tab');
    await page.keyboard.type(number);
    await page.keyboard.press('Enter');
  }
  await list.getByText('Horloge').click();
  await list.getByRole('button', { name: 'Monter' }).click();
  await list.getByRole('button', { name: 'OK' }).click();
  await expect(window.locator('tbody tr').first()).toContainText('Horloge');

  await window.getByRole('button', { name: 'Fichier' }).click();
  await page.getByText('Masquer la fenêtre').click();
  await expect(xp.windows).toHaveCount(0);
  await page.getByTitle("en attente d'un appel").dblclick();
  await window.getByRole('button', { name: 'Fermer', exact: true }).click();
  await xp.dialog('Confirmation de sortie du Numéroteur téléphonique').getByRole('button', { name: 'Oui' }).click();
  await expect(xp.windows).toHaveCount(0);
  await expect(page.getByTitle("en attente d'un appel")).toHaveCount(0);
});

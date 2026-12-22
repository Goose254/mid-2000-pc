import { expect, test } from './fixtures';

test('Performances : le Moniteur système relève, ajoute, met en évidence et fige', async ({ xp, page }) => {
  await xp.run('perfmon.msc');
  const monitor = xp.window('Performances');
  const legend = monitor.getByRole('listbox', { name: 'Légende' });
  await expect(legend.getByRole('option')).toHaveCount(3);

  await monitor.getByRole('button', { name: /^Ajouter/ }).click();
  const add = xp.dialog('Ajouter des compteurs');
  await add.getByRole('combobox', { name: /Objet de performance/ }).click();
  await page.getByRole('option', { name: 'Mémoire', exact: true }).click();
  await add.getByRole('option', { name: 'Méga-octets disponibles' }).click();
  await add.getByRole('button', { name: 'Ajouter' }).click();
  await add.getByRole('button', { name: 'Fermer' }).last().click();
  await expect(legend.getByRole('option', { selected: true })).toContainText('Méga-octets disponibles');
  await expect(monitor.locator('dd').first()).toHaveText(/^1\d{3},000$/);

  await page.keyboard.press('Control+h');
  await expect(monitor.getByRole('button', { name: /^Surbrillance/ })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Control+f');
  await expect(monitor.getByRole('button', { name: /^Mettre à jour/ })).toBeEnabled();

  await page.keyboard.press('Control+r');
  await expect(monitor).toContainText('Disque physique');
  await page.keyboard.press('Delete');
  await page.keyboard.press('Control+g');
  await expect(legend.getByRole('option')).toHaveCount(3);
});

test('Performances : les bornes de l\'axe vertical sont vérifiées', async ({ xp, page }) => {
  await xp.run('perfmon.msc');
  await expect(xp.window('Performances')).toBeVisible();
  await page.keyboard.press('Control+q');
  const sheet = xp.dialog('Propriétés de Moniteur système');
  await sheet.getByRole('tab', { name: 'Courbe' }).click();
  await sheet.getByRole('textbox', { name: /Maximum/ }).fill('0');
  await sheet.getByRole('button', { name: 'OK' }).click();
  await expect(page.getByText('L\'échelle maximale doit être supérieure')).toBeVisible();
});

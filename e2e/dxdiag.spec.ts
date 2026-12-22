import { expect, test } from './fixtures';

const TITLE = 'Outil de diagnostic DirectX';

test.beforeEach(async ({ xp, page }) => {
  await xp.run('dxdiag');
  const question = xp.dialog(TITLE);
  await expect(question).toContainText('signés numériquement');
  await question.getByRole('button', { name: 'Oui' }).click();
  await page.getByRole('tab', { name: 'Affichage', exact: true }).click();
});

test('DxDiag : désactiver DirectDraw rend Direct3D indisponible, et le reste à la réouverture', async ({ xp, page }) => {
  const tool = xp.window(TITLE);
  await tool.getByRole('button', { name: /^Désactiver - Accélération DirectDraw/ }).click();
  await xp.dialog(TITLE).getByRole('button', { name: 'OK' }).click();
  await expect(tool.getByRole('button', { name: 'Tester Direct3D' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(tool).toBeHidden();

  await xp.run('dxdiag');
  await page.getByRole('tab', { name: 'Affichage', exact: true }).click();
  await expect(tool.getByRole('button', { name: /^Activer - Accélération DirectDraw/ })).toBeVisible();
});

test('DxDiag : le cube de Direct3D s\'arrête à la première touche', async ({ xp, page }) => {
  const tool = xp.window(TITLE);
  await tool.getByRole('button', { name: 'Tester Direct3D' }).click();
  await xp.dialog(TITLE).getByRole('button', { name: 'Oui' }).click();
  for (let version = 7; version <= 9; version += 1) {
    await xp.dialog(TITLE).getByRole('button', { name: 'OK' }).click();
    await expect(page.locator('canvas[aria-label="cube"]')).toBeVisible();
    await page.keyboard.press('Space');
  }
  await expect(tool.getByRole('textbox', { name: 'Remarques' })).toHaveValue(/Direct3D 9\s: Vous avez annulé le test/);
});

test('DxDiag : enregistre un rapport qui s\'ouvre dans le Bloc-notes', async ({ xp }) => {
  await xp.window(TITLE).getByRole('button', { name: /^Enregistrer toutes/ }).click();
  await xp.dialog('Enregistrer sous').getByRole('button', { name: 'Enregistrer' }).click();
  await expect(xp.dialog('Enregistrer sous')).toBeHidden();
  await xp.run('notepad "C:\\Documents and Settings\\Utilisateur\\Bureau\\DxDiag.txt"');
  await expect(xp.window('DxDiag').getByRole('textbox')).toHaveValue(/System Information[\s\S]*NVIDIA GeForce 7800 GTX/);
});

import { expect, test } from './fixtures';

const BLUE = 'rgb(49, 106, 197)';

test('« Parcourir » met en surbrillance le dossier cliqué, puis l’ouvre', async ({ xp, page }) => {
  await xp.startButton.click();
  await xp.menuItem('Exécuter...').click();
  await xp.window('Exécuter').getByRole('button', { name: 'Parcourir...' }).click();
  const dialog = page.getByRole('dialog', { name: 'Parcourir' });
  const folder = dialog.getByRole('option', { name: 'Ma musique' });
  await folder.click();
  await expect(folder).toHaveAttribute('aria-selected', 'true');
  await expect(dialog.getByRole('option', { name: 'Mes images' })).toHaveAttribute('aria-selected', 'false');
  await expect(folder.getByText('Ma musique')).toHaveCSS('background-color', BLUE);
  await dialog.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await expect(dialog.getByRole('option', { name: 'Mes images' })).toHaveCount(0);
});

test('en mosaïque, le type et la taille prennent la surbrillance avec le nom', async ({ xp }) => {
  await xp.run('C:\\WINDOWS\\system32');
  const explorer = xp.window('system32');
  await explorer.getByText('charmap', { exact: true }).click();
  const tile = explorer.locator('[class*=tileText]').filter({ hasText: 'charmap' });
  await expect(tile).toHaveCSS('background-color', BLUE);
  await expect(tile.getByText('79 Ko')).toHaveCSS('color', 'rgb(255, 255, 255)');
});

test('un long nom choisi s’affiche en entier sans pousser la rangée du dessous', async ({ xp, page }) => {
  const name = 'Un nom de dossier vraiment très long qui tient sur au moins cinq lignes sous son icône';
  await xp.run('cmd');
  await expect(xp.window('Invite de commandes').getByRole('textbox')).toBeFocused();
  await page.keyboard.type(`md "C:\\Essai\\${name}"`);
  await page.keyboard.press('Enter');
  for (let index = 1; index <= 20; index += 1) {
    await page.keyboard.type(`md C:\\Essai\\Zone${index}`);
    await page.keyboard.press('Enter');
  }
  await xp.run('C:\\Essai');
  const explorer = xp.window('Essai');
  const items = explorer.getByRole('listbox', { name: 'Contenu du dossier' }).getByRole('option');
  const folder = items.filter({ hasText: 'Un nom' });
  const places = () => items.evaluateAll((all) => all.map((item) => (item as HTMLElement).offsetTop));
  for (const view of ['Icônes', 'Miniatures']) {
    await xp.menu(explorer, 'Affichage', view);
    await expect(items).toHaveCount(21);
    const before = await places();
    const folded = (await folder.locator('[class*=_name_]').boundingBox())!.height;
    await folder.click();
    await expect.poll(async () => (await folder.locator('[class*=_name_]').boundingBox())!.height).toBeGreaterThan(folded + 20);
    expect(await places()).toEqual(before);
    await items.filter({ hasText: 'Zone20' }).click();
  }
});

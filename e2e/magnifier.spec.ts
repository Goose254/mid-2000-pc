import { expect, test } from './fixtures';

test('la Loupe grossit ce qui entoure la souris, puis le texte tapé', async ({ xp, page }) => {
  await xp.run('magnify');
  await xp.dialog('Loupe Microsoft').getByRole('button', { name: 'OK' }).click();
  const lens = page.getByRole('region', { name: 'Loupe' });
  await expect(lens).toBeVisible();

  const frame = lens.locator('iframe');
  const copy = frame.contentFrame();
  await expect(copy.getByText('Suivre le pointeur de la souris')).toBeAttached();
  await page.mouse.move(300, 400);
  await expect(frame).toHaveAttribute('style', /scale\(2\)/);
  const before = await frame.getAttribute('style');
  await page.mouse.move(700, 600);
  await expect(frame).not.toHaveAttribute('style', before!);

  await xp.run('notepad');
  await expect(xp.window('Bloc-notes').locator('textarea')).toBeFocused();
  await page.keyboard.type('Bonjour');
  await expect(copy.locator('textarea')).toHaveValue('Bonjour');

  // Tirée loin du bord, elle flotte ; « Quitter » la ferme avec ses réglages.
  await page.mouse.move(500, 50);
  await page.mouse.down();
  await page.mouse.move(600, 500, { steps: 5 });
  await page.mouse.up();
  await expect(lens).toHaveAttribute('data-dock', 'none');
  await lens.click({ button: 'right' });
  await xp.menuItem('Quitter').click();
  await expect(lens).toHaveCount(0);
  await expect(xp.window('Paramètres de la Loupe')).toHaveCount(0);
});

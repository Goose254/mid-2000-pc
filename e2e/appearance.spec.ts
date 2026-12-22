import { expect, test } from './fixtures';

test("une section du volet de l'Explorateur se replie et sa flèche se retourne", async ({ xp }) => {
  await xp.run('explorer');
  const explorer = xp.window('Poste de travail');
  const toggle = explorer.getByRole('button', { name: 'Autres emplacements' });
  const arrow = toggle.locator('[class*=collapseButton]');
  const transform = () => arrow.evaluate((element) => getComputedStyle(element, '::before').transform);

  // Le chevron remplit le rond : rogné, il se réduisait à quelques points.
  const chevron = await arrow.evaluate((element) => getComputedStyle(element, '::before').height);
  expect(parseFloat(chevron)).toBeGreaterThanOrEqual(16);
  expect(await transform()).toBe('none');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(await transform()).toMatch(/^matrix\(-1/);
});

test("une info-bulle s'affiche au survol, sans priver le bouton de son nom", async ({ xp, page }) => {
  await xp.run('wordpad');
  const bold = xp.window('WordPad').getByRole('button', { name: 'Gras' });
  await bold.hover();
  await expect(page.getByRole('tooltip')).toHaveText('Gras');
  await expect(bold).toHaveAccessibleName('Gras');

  await page.mouse.move(5, 500);
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  await expect(bold).toHaveAttribute('title', 'Gras');
});

test('les polices de repli sont livrées avec le site', async ({ page }) => {
  await page.goto('/');
  const loaded = await page.evaluate(async () => {
    const fonts = ["11px 'Wine Tahoma'", "bold 11px 'Wine Tahoma'", "bold 13px 'Fira Sans'"];
    return (await Promise.all(fonts.map((font) => document.fonts.load(font)))).map((faces) => faces.length);
  });
  expect(loaded).toEqual([1, 1, 1]);
});

test.describe('en anglais', () => {
  test.use({ locale: 'en-US' });

  test('les boutons du Démineur restent dans sa barre de titre', async ({ xp }) => {
    await xp.openIcon('Minesweeper');
    const game = xp.window('Minesweeper');
    const frame = (await game.boundingBox())!;
    const close = (await xp.titleBar(game).locator('button').last().boundingBox())!;
    expect(close.x + close.width).toBeLessThanOrEqual(frame.x + frame.width);
    await expect(game.getByRole('button', { name: 'Help' })).toBeVisible();
  });
});

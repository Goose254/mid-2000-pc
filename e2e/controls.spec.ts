import { expect, test } from './fixtures';

test('une liste déroulante est celle de Windows XP, à la souris comme au clavier', async ({ xp, page }) => {
  await xp.run('desk.cpl');
  const display = xp.window('Propriétés de Affichage');
  await display.getByRole('tab', { name: 'Apparence' }).click();
  await expect(page.locator('select')).toHaveCount(0);

  const scheme = display.getByLabel('Modèle de couleurs');
  await scheme.click();
  const list = page.getByRole('listbox').filter({ has: page.getByRole('option', { name: 'Vert olive' }) });
  await expect(list).toBeVisible();
  // La liste s'ouvre juste sous le champ et en prend la largeur.
  const field = (await scheme.boundingBox())!;
  const opened = (await list.boundingBox())!;
  expect(opened.width).toBe(field.width);
  expect(opened.y).toBeCloseTo(field.y + field.height, 0);

  await page.keyboard.press('Escape');
  await expect(list).toHaveCount(0);
  await expect(display).toBeVisible();

  await page.keyboard.press('a');
  await expect(scheme).toHaveText('Argent');
});

test('les ascenseurs sont ceux de Windows XP et font défiler leur zone', async ({ xp, page }) => {
  await xp.run('services.msc');
  const services = xp.window('Services');
  const bar = services.locator('xp-scrollbar').first();
  await expect(bar).toBeVisible();
  const area = services.locator('[data-scroll-y]').first();
  const scrolled = () => area.evaluate((element) => element.scrollTop);
  expect(await area.evaluate((element) => getComputedStyle(element).scrollbarWidth)).toBe('none');

  await area.hover();
  await page.mouse.wheel(0, 120);
  await expect.poll(scrolled).toBeGreaterThan(0);
});

test('aucun champ ne garde le contour de focus du navigateur', async ({ xp, page }) => {
  await xp.run('notepad');
  await expect(page.locator('textarea')).toBeFocused();
  expect(await page.locator('textarea').evaluate((element) => getComputedStyle(element).outlineStyle)).toBe('none');
});

test('le thème argent est gris partout', async ({ xp, page }) => {
  await xp.run('desk.cpl');
  const display = xp.window('Propriétés de Affichage');
  await display.getByRole('tab', { name: 'Apparence' }).click();
  await display.getByLabel('Modèle de couleurs').click();
  await page.getByRole('option', { name: 'Argent' }).click();
  await display.getByRole('button', { name: 'Appliquer' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-color-scheme', 'silver');
  const color = (name: string) =>
    page.evaluate((property) => getComputedStyle(document.documentElement).getPropertyValue(property).trim(), name);
  await expect.poll(() => color('--face')).toBe('#e0dfe3');
  await expect(display.locator('[class*=window-content-wrapper]')).toHaveCSS('background-color', 'rgb(224, 223, 227)');
});

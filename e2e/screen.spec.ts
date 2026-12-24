import { expect, test } from './fixtures';

const settings = async (xp: import('./fixtures').XpDesktop) => {
  await xp.run('desk.cpl');
  const window = xp.window('Propriétés de Affichage');
  await window.getByRole('tab', { name: 'Paramètres' }).click();
  return window;
};

test('une résolution confirmée s’applique à tout le site, et y reste', async ({ xp, page }) => {
  const sheet = await settings(xp);
  await sheet.getByRole('slider').focus();
  await page.keyboard.press('Home');
  await expect(sheet.getByText('800 par 600 pixels')).toBeVisible();
  await sheet.getByRole('button', { name: 'Appliquer' }).click();
  await xp.dialog('Paramètres du moniteur').getByRole('button', { name: 'Oui' }).click();

  // 1280 × 800 : l'écran garde ses proportions, entre deux bandes noires.
  await expect.poll(() => page.evaluate(() => [window.innerWidth, window.innerHeight])).toEqual([800, 600]);
  expect(await xp.taskbar.evaluate((element) => element.getBoundingClientRect().width)).toBe(800);

  // La fenêtre suit la souris, à l'échelle : cent pixels du navigateur en font soixante-quinze.
  const position = () => sheet.evaluate((element) => Math.round(element.getBoundingClientRect().left));
  const before = await position();
  const title = await xp.titleBar(sheet).evaluate((element) => {
    const { left, top, height } = element.getBoundingClientRect();
    // Des bandes noires : (1280 - 800 × 4/3) / 2.
    return { x: (left + 80) * (4 / 3) + 320 / 3, y: (top + height / 2) * (4 / 3) };
  });
  await page.mouse.move(title.x, title.y);
  await page.mouse.down();
  await page.mouse.move(title.x + 100, title.y, { steps: 5 });
  await page.mouse.up();
  expect(Math.abs((await position()) - before - 75)).toBeLessThanOrEqual(1);

  // Une boîte et un menu s'ouvrent là où il faut.
  await xp.startButton.click();
  await expect(xp.menuItem('Exécuter...')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.reload();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mid-2000-pc-screen-v1')!) as unknown)).toMatchObject({ size: { width: 800, height: 600 } });
});

test('sans réponse, l’écran d’avant revient au bout de quinze secondes', async ({ xp, page }) => {
  const sheet = await settings(xp);
  await sheet.getByRole('button', { name: 'Avancé' }).click();
  const monitor = page.getByRole('dialog', { name: /Moniteur Plug-and-Play et/ });
  await monitor.getByRole('tab', { name: 'Écran' }).click();
  await monitor.getByText('Masquer les modes').click();
  await monitor.getByRole('combobox').click();
  await page.getByRole('option', { name: '120 hertz' }).click();
  await monitor.getByRole('button', { name: 'Appliquer' }).click();
  await expect(page.getByText('HORS FRÉQUENCE')).toBeVisible();
  await page.clock.runFor(16_000);
  await expect(page.getByText('HORS FRÉQUENCE')).toHaveCount(0);
  await expect(monitor.getByRole('combobox')).toBeVisible();
});

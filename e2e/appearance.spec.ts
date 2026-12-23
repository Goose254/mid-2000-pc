import { expect, test } from './fixtures';

test("une section du volet de l'Explorateur se replie et sa flèche se retourne", async ({ xp }) => {
  await xp.run('explorer');
  const explorer = xp.window('Poste de travail');
  const toggle = explorer.getByRole('button', { name: 'Autres emplacements' });
  const arrow = toggle.locator('[class*=collapseButton]');
  const image = () => arrow.evaluate((element) => getComputedStyle(element).backgroundImage);

  // Le dessin tient en entier dans son bouton : rogné, il se réduisait à quelques points.
  expect(await arrow.boundingBox()).toMatchObject({ width: 21, height: 22 });
  const opened = await image();
  expect(opened).toContain('data:image');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(await image()).not.toBe(opened);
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
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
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

test('aucun texte dessiné au point près ne tombe entre deux pixels', async ({ xp, page }) => {
  // Colonnes en pourcentage, textes centrés sur plusieurs lignes, boutons qui se partagent la barre des tâches.
  for (const command of ['appwiz.cpl', 'wab', 'services.msc', 'sysdm.cpl']) await xp.run(command);
  const blurred = () =>
    page.evaluate(() => {
      const found: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.nodeValue?.trim() || !/^["']?XP /.test(getComputedStyle(node.parentElement!).fontFamily)) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const { left, width } of range.getClientRects()) {
          if (width > 0 && Math.abs(left - Math.round(left)) > 0.04) found.push(`${node.nodeValue.trim()} @${left}`);
        }
      }
      return found;
    });
  await expect.poll(blurred).toEqual([]);
});

test("l'icône d'une bulle de la zone de notification fait 16 pixels", async ({ xp, page }) => {
  await expect(xp.taskbar).toBeVisible();
  const icon = page.locator('[data-balloon] img').first();
  // Une bulle sort peu après l'ouverture de session.
  for (let second = 0; second < 30 && !(await icon.isVisible()); second += 1) await page.clock.runFor(1000);
  expect(await icon.boundingBox()).toMatchObject({ width: 16, height: 16 });
});

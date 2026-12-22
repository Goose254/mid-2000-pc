import { expect, test } from './fixtures';

test.use({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });

test('les fenêtres tiennent sur un téléphone', async ({ xp, page }) => {
  for (const [command, title] of [
    ['desk.cpl', 'Propriétés de Affichage'],
    ['control', 'Panneau de configuration'],
    ['notepad', 'Bloc-notes'],
    ['appwiz.cpl', 'Ajouter ou supprimer des programmes'],
    ['wscui.cpl', 'Centre de sécurité'],
  ]) {
    await xp.run(command);
    const box = (await xp.window(title).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    await xp.close(xp.window(title));
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

import { expect, test } from './fixtures';
import type { Locator, Page } from '@playwright/test';

/** Playwright ne connaît pas les boutons latéraux ; le protocole du navigateur, si. */
const press = async (page: Page, target: Locator, button: 'back' | 'forward'): Promise<void> => {
  const box = (await target.boundingBox())!;
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2, button, clickCount: 1 };
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchMouseEvent', { ...at, type: 'mousePressed' });
  await session.send('Input.dispatchMouseEvent', { ...at, type: 'mouseReleased' });
  await session.detach();
};

test('les boutons latéraux de la souris agissent sur la fenêtre, pas sur le navigateur', async ({ xp, page }) => {
  // Une page avant et une page après : sans protection, chaque appui quitterait la simulation.
  await page.evaluate(() => {
    history.pushState('ici', '');
    history.pushState('après', '');
  });
  await page.goBack();
  const stays = async () => expect(await page.evaluate(() => history.state)).toBe('ici');

  await xp.run('C:\\');
  const explorer = xp.windows.last();
  await explorer.getByRole('option', { name: 'WINDOWS' }).dblclick();
  await expect(xp.window('WINDOWS')).toBeVisible();
  await press(page, explorer, 'back');
  await expect(xp.window('WINDOWS')).toHaveCount(0);
  await press(page, explorer, 'forward');
  await expect(xp.window('WINDOWS')).toBeVisible();

  await xp.run('http://www.toile2000.pc/');
  const browser = xp.window('Microsoft Internet Explorer');
  await browser.getByRole('link', { name: 'Pages personnelles' }).click();
  await expect(browser.getByRole('textbox', { name: 'Adresse' })).toHaveValue(/kevin/);
  await press(page, browser, 'back');
  await expect(browser.getByRole('textbox', { name: 'Adresse' })).toHaveValue(/www\.toile2000/);

  // Bureau, barre des tâches : rien à parcourir, et la page reste là.
  await press(page, xp.taskbar, 'back');
  await press(page, xp.taskbar, 'forward');
  await page.waitForTimeout(300);
  await stays();
});

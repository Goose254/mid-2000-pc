import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { download, install } from './installs';

/** La page perso du compte « Utilisateur », ses publicités, les programmes qu'elle fait gagner et les astuces. */
const OWN_PAGE = 'http://membres.toile2000.pc/utilisateur/';
const GAME_KEY = 'mid-2000-pc-home-page-v1';

/** Une partie déjà commencée, posée avant le démarrage. */
const saved = (game: Record<string, unknown>) => ({
  storageState: { cookies: [], origins: [{ origin: 'http://127.0.0.1:4173', localStorage: [{ name: GAME_KEY, value: JSON.stringify(game) }] }] },
});
const savedGame = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), GAME_KEY);

test('la page perso se remplit avec les visites, et se retrouve', async ({ xp, page }) => {
  await xp.run('iexplore');
  const browser = xp.window('Microsoft Internet Explorer');
  await browser.getByRole('link', { name: 'Voir ma page' }).click();
  const refresh = browser.locator('[class*=_refresh_]');
  for (let visit = 0; visit < 15; visit += 1) await refresh.click();
  await expect(browser.locator('[data-points]')).toHaveText(/^\d{2}$/);

  await browser.getByRole('button', { name: /^Étoile qui tourne 15 points/ }).click();
  const star = browser.getByRole('button', { name: /^Étoile qui tourne 1 \d+ points/ });
  await expect(star).toBeVisible();
  await xp.close(browser);

  await xp.run(OWN_PAGE);
  await expect(star).toBeVisible();
  // Le premier achat est aussi une astuce : la page la publie.
  await browser.getByRole('tab', { name: 'Astuces' }).click();
  await expect(browser.getByText(/^\d+ astuces? essayées? sur \d+/)).toBeVisible();
  expect((await savedGame(page)).adds).toEqual({ star: 1 });
});

test.describe('publicités', () => {
  test.use(saved({ visits: 4_800, allTime: 4_800, points: 940, adds: { star: 14, guestbook: 4 } }));

  test('sont bloquées, puis autorisées pour ce site', async ({ xp, page }) => {
    await xp.run(OWN_PAGE);
    const browser = xp.window('Microsoft Internet Explorer').first();
    await expect(browser.getByText('Mon atelier')).toBeVisible();
    await page.clock.fastForward(61_000);
    // La première fois, Windows explique la barre d'informations.
    await xp.dialog().getByRole('button', { name: 'OK' }).click();
    await browser.getByRole('alert').click();
    await page.getByRole('menuitem', { name: 'Toujours autoriser' }).click();
    await xp.dialog().getByRole('button', { name: 'Oui' }).click();

    // Le bouton bouge sans arrêt.
    await page.getByRole('button', { name: 'RETIRER MES VISITES' }).click({ force: true });
    // La partie s'enregistre toutes les dix secondes.
    await page.clock.runFor(11_000);
    expect((await savedGame(page)).popups).toBe(1);
  });

  test('passent une par une avec Ctrl', async ({ xp, page }) => {
    await xp.run(OWN_PAGE);
    const browser = xp.window('Microsoft Internet Explorer').first();
    await expect(browser.getByText('Mon atelier')).toBeVisible();
    await page.clock.fastForward(61_000);
    await xp.dialog().getByRole('button', { name: 'OK' }).click();

    // Un clic ordinaire ne la libère pas, sur la page comme dans la barre d'outils.
    const refresh = browser.getByRole('button', { name: 'Actualiser', exact: true });
    await refresh.last().click();
    await refresh.first().click();
    await expect(browser.getByRole('alert')).toBeVisible();
    await refresh.last().click({ modifiers: ['Control'] });
    await expect(page.getByRole('button', { name: 'RETIRER MES VISITES' })).toBeVisible();
    await expect(browser.getByRole('alert')).toHaveCount(0);
  });
});

test.describe('programmes d’Essayez-Moi', () => {
  test.slow();

  test('s’arrêtent au bout d’une minute, sauf avec « Tout débloquer »', async ({ xp, page }) => {
    await install(xp, 'pixel', 'Pixel');
    const cat = page.locator('[data-pixel]');
    const trial = page.getByRole('status').filter({ hasText: "Pixel, version d'essai" });
    await expect(cat).toBeVisible();
    await expect(trial).toBeVisible();
    await page.clock.fastForward(61_000);
    const over = xp.window("Pixel - Version d'essai");
    await expect(over).toContainText('Votre minute est passée.');
    await expect(cat).toHaveCount(0);
    await over.getByRole('button', { name: 'Encore une minute' }).click();
    await expect(cat).toBeVisible();

    await xp.run('www.essayez-moi.pc/licences');
    await page.getByRole('checkbox', { name: 'Tout débloquer' }).check();
    await page.getByRole('button', { name: 'Valider' }).click();
    await expect(trial).toHaveCount(0);
    await page.clock.fastForward(61_000);
    await expect(cat).toBeVisible();
  });

  for (const { id, name, start } of [
    { id: 'cassebureau', name: 'Casse-bureau', start: install },
    { id: 'aquarium', name: 'Aquarium', start: install },
    { id: 'apesanteur', name: 'Apesanteur', start: install },
    { id: 'cube', name: 'Cube', start: install },
    { id: 'skins', name: 'Zicamp', start: install },
    // Une démo ne s'installe pas.
    { id: 'demo', name: 'Gratin', start: download },
  ]) {
    test(`${name} se lance, s’arrête, et rend Windows intact`, async ({ xp, page }) => {
      await start(xp, id, name);
      await expect(page.getByRole('status').filter({ hasText: `${name}, version d'essai` })).toBeVisible({ timeout: 15_000 });
      await page.clock.fastForward(61_000);
      const over = xp.window(`${name} - Version d'essai`);
      await over.getByRole('button', { name: 'Quitter' }).click();
      await expect(over).toHaveCount(0);

      // Plus rien ne recouvre le Bureau, et Windows répond comme avant.
      await xp.run('notepad');
      await expect(xp.window('Bloc-notes')).toBeVisible();
      await xp.close(xp.window('Bloc-notes'));
      await xp.openIcon('Corbeille');
      await expect(xp.window('Corbeille')).toBeVisible();
    });
  }
});

test('une astuce se coche sous les yeux de qui la lit', async ({ xp, page }) => {
  await xp.run('www.astuces-xp.pc/coulisses#winver-proprietaire');
  const browser = xp.windows.filter({ has: page.locator('[data-page]') });
  const tip = browser.locator('#winver-proprietaire');
  await expect(tip).toHaveAttribute('data-target', '');
  await expect(tip).not.toHaveAttribute('data-tried');
  const count = browser.locator('[data-count=""]');
  await expect(count).toHaveText(/^\d+$/);
  // Le démarrage a pu cocher la sienne : Playwright y passe pour quelqu'un qui écoute.
  const before = Number(await count.textContent());
  await xp.run('winver');
  await expect(tip).toHaveAttribute('data-tried', '');
  await expect(count).toHaveText(String(before + 1));
  await xp.close(xp.window('À propos de Windows'));

  await browser.getByRole('link', { name: 'Au hasard' }).click();
  await expect(browser.locator('article[data-target]')).toBeVisible();
  await browser.getByRole('textbox', { name: 'Chercher une astuce' }).fill('démineur');
  await browser.getByRole('button', { name: 'Chercher', exact: true }).click();
  await expect(browser.getByText(/astuces avec «\sdémineur\s»/)).toBeVisible();
  const overflow = await browser.locator('[data-page]').evaluate((host) => host.parentElement!.scrollWidth - host.parentElement!.clientWidth);
  expect(overflow).toBe(0);
});

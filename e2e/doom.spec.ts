import type { Locator } from '@playwright/test';
import { fakeLevels } from '../src/apps/Programs/__tests__/levels';
import { expect, readDisk, test, XpDesktop } from './fixtures';

/** De la page d'accueil de Toile 2000 jusqu'au jeu lancé. */
const install = async (xp: XpDesktop): Promise<Locator> => {
  await xp.run('www.toile2000.pc');
  await xp.page.getByRole('link', { name: 'DOOM tourne aussi sur ce PC' }).click();
  await xp.page.getByRole('link', { name: 'Télécharger DOOM Shareware' }).click();
  await xp.dialog('Téléchargement de fichier').getByRole('button', { name: 'Ouvrir' }).click();
  await xp.dialog('Fichier ouvert - Avertissement de sécurité').getByRole('button', { name: 'Exécuter' }).click({ timeout: 20_000 });
  const setup = xp.window('Installation de DOOM Shareware');
  const next = setup.getByRole('button', { name: 'Suivant >' });
  await next.click();
  await setup.getByText("Je comprends et j'accepte").click();
  await next.click();
  await next.click();
  await next.click();
  await setup.getByRole('button', { name: 'Terminer' }).click({ timeout: 20_000 });
  await xp.close(xp.window('Internet Explorer'));
  const game = xp.window('DOOM Shareware');
  await expect.poll(() => colors(game), { timeout: 20_000 }).toBeGreaterThan(50);
  return game;
};

/** Nombre de couleurs à l'image : un écran vide n'en a qu'une. */
const colors = (game: Locator): Promise<number> =>
  game.page().locator('canvas[width="320"]').evaluate((canvas: HTMLCanvasElement) => new Set(new Uint32Array(canvas.getContext('2d')!.getImageData(0, 0, 320, 200).data.buffer)).size, undefined, { timeout: 1000 }).catch(() => 0);

const press = async (xp: XpDesktop, ...keys: string[]) => {
  for (const key of keys) {
    await xp.page.keyboard.press(key, { delay: 60 });
    await xp.page.waitForTimeout(150);
  }
};

/** Nouvelle partie, premier épisode, difficulté proposée. */
const startLevel = (xp: XpDesktop) => press(xp, 'Escape', 'Enter', 'Enter', 'Enter');

/** Menu Niveaux, puis un fichier du vrai ordinateur. */
const addLevels = async (xp: XpDesktop, game: Locator, buffer: Buffer): Promise<void> => {
  await game.getByText('Niveaux', { exact: true }).click();
  await xp.menuItem('Ajouter mes niveaux...').click();
  const question = xp.dialog('DOOM Shareware');
  await expect(question).toContainText("n'est jamais envoyé sur Internet");
  const choosing = xp.page.waitForEvent('filechooser');
  await question.getByRole('button', { name: 'Parcourir...' }).click();
  await (await choosing).setFiles({ name: 'DOOM.WAD', mimeType: 'application/octet-stream', buffer });
};

test.describe('Doom', () => {
  test.slow();

  test('joue les niveaux du jeu complet, les garde après rechargement et les retire', async ({ xp, page }) => {
    const sent: string[] = [];
    page.on('request', (request) => request.method() !== 'GET' && sent.push(request.url()));
    const shareware = await install(xp);
    await addLevels(xp, shareware, Buffer.from('bonjour'));
    const refusal = xp.dialog('DOOM Shareware');
    await expect(refusal).toContainText("Ce n'est pas un fichier de niveaux de DOOM.");
    await refusal.getByRole('button', { name: 'OK' }).click();

    await addLevels(xp, shareware, fakeLevels('ultimate'));
    const game = xp.window('The Ultimate DOOM');
    await expect(game).toBeVisible({ timeout: 20_000 });
    await expect.poll(() => colors(game), { timeout: 20_000 }).toBeGreaterThan(50);
    // Quatrième épisode, puis une partie rangée à part de celles du shareware.
    await press(xp, 'Escape', 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'Enter');
    await page.waitForTimeout(1000);
    await press(xp, 'F2', 'Enter', 'a', 'Enter');
    await expect.poll(() => readDisk(page)).toContain('doom1sv0.dsg');
    await xp.close(game);
    await expect(game).toHaveCount(0);

    await xp.boot();
    await xp.openIcon('DOOM Shareware');
    await expect(game).toBeVisible({ timeout: 20_000 });
    await expect.poll(() => colors(game), { timeout: 20_000 }).toBeGreaterThan(50);
    await game.getByText('Niveaux', { exact: true }).click();
    await xp.menuItem('Retirer ces niveaux...').click();
    await xp.dialog('DOOM Shareware').getByRole('button', { name: 'Oui' }).click();
    await expect(shareware).toBeVisible({ timeout: 20_000 });
    await expect.poll(() => readDisk(page)).not.toContain('"doom.wad"');
    expect(sent).toEqual([]);
  });

  test('dit que la place manque dans le navigateur, et garde le shareware', async ({ xp, page }) => {
    const game = await install(xp);
    // Un navigateur à court de place annule la transaction ; ici, seuls les niveaux n'entrent plus.
    await page.evaluate(() => {
      const { put } = IDBObjectStore.prototype;
      IDBObjectStore.prototype.put = function (value, key) {
        const request = put.call(this, value, key);
        if (typeof value === 'string' && value.length > 4_000_000) request.onsuccess = () => this.transaction.abort();
        return request;
      };
    });
    await addLevels(xp, game, fakeLevels('doom'));
    const failure = xp.dialog('DOOM Shareware');
    await expect(failure).toContainText('pas assez de place dans ce navigateur', { timeout: 20_000 });
    await failure.getByRole('button', { name: 'OK' }).click();
    await expect(game).toBeVisible();
    expect(await readDisk(page)).not.toContain('"doom.wad"');
  });

  test('se télécharge, se joue, s’enregistre, se recharge et se désinstalle', async ({ xp, page }) => {
    const game = await install(xp);
    await startLevel(xp);
    await page.waitForTimeout(1500);
    await press(xp, 'F2', 'Enter', 'e', 's', 's', 'a', 'i', 'Enter');
    await expect.poll(() => readDisk(page)).toContain('doomsav0.dsg');
    // Les niveaux ne pèsent rien dans le navigateur : seul leur nom est gardé.
    expect((await readDisk(page)).includes('builtin:doom1.wad/4196020')).toBe(true);

    await xp.run('taskmgr');
    const tasks = xp.window('Gestionnaire des tâches de Windows');
    await expect(tasks.getByText('DOOM Shareware', { exact: true })).toBeVisible();
    await xp.close(tasks);

    // La partie se retrouve au lancement suivant.
    await xp.close(game);
    await expect(game).toHaveCount(0);
    await expect.poll(() => readDisk(page)).toContain('doom.ini');
    await xp.openIcon('DOOM Shareware');
    await expect.poll(() => colors(game), { timeout: 20_000 }).toBeGreaterThan(50);
    await press(xp, 'F3', 'Enter');
    await page.waitForTimeout(1000);
    await expect.poll(() => colors(game)).toBeGreaterThan(50);
    await xp.close(game);
    await expect(game).toHaveCount(0);

    await xp.run('appwiz.cpl');
    const list = xp.window('Ajouter ou supprimer des programmes');
    await list.getByText('DOOM Shareware').first().click();
    await list.getByRole('button', { name: 'Modifier/Supprimer' }).click();
    await xp.window('Désinstallation de DOOM Shareware').getByRole('button', { name: 'Oui' }).click();
    await expect(xp.icon('DOOM Shareware')).toHaveCount(0);
    await expect.poll(() => readDisk(page)).not.toContain('doom1.wad');
    // Les parties sont à l'utilisateur.
    expect(await readDisk(page)).toContain('doomsav0.dsg');
  });

  test('passe en plein écran, en 800 par 600 comme ailleurs', async ({ xp, page }) => {
    await xp.run('desk.cpl');
    const sheet = xp.window('Propriétés de Affichage');
    await sheet.getByRole('tab', { name: 'Paramètres' }).click();
    await sheet.getByRole('slider').focus();
    await page.keyboard.press('Home');
    await sheet.getByRole('button', { name: 'OK' }).click();
    await xp.dialog('Paramètres du moniteur').getByRole('button', { name: 'Oui' }).click();

    const game = await install(xp);
    await startLevel(xp);
    const picture = page.locator('canvas[width="320"]');
    const box = () => picture.evaluate((canvas) => { const { width, height } = canvas.getBoundingClientRect(); return [Math.round(width), Math.round(height)]; });
    // Le menu : une taille plus petite, puis le plein écran.
    await game.getByText('Affichage', { exact: true }).click();
    await xp.menuItem('320 par 240').click();
    await expect.poll(box).toEqual([320, 240]);
    await page.keyboard.press('Alt+Enter', { delay: 60 });
    await expect.poll(box).toEqual([800, 600]);
    await page.keyboard.press('Alt+Enter', { delay: 60 });
    await expect.poll(box).toEqual([320, 240]);
  });
});

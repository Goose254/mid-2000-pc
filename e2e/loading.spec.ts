import type { Page, Route } from '@playwright/test';
import { expect, readDisk, test, XpDesktop } from './fixtures';

const START = /\/assets\/start-[^/]+\.js$/;

const bios = (page: Page) => page.getByRole('img', { name: 'BIOS' });
const failure = (page: Page) => page.getByRole('alert');
const notFound = (route: Route) => route.fulfill({ status: 404, body: '' });

/** Fait manquer un fichier jusqu'au chargement numéro `last` ; 0 : dans la page déjà ouverte. */
const lose = async (page: Page, file: string | RegExp, last: number, fail: (route: Route) => Promise<void> = notFound) => {
  const seen = { loads: 0 };
  page.on('request', (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) seen.loads += 1;
  });
  await page.route(file, (route) => (seen.loads <= last ? fail(route) : route.continue()));
  return seen;
};

/** Met dans le lecteur A: une disquette qui porte le noyau de KolibriOS. */
const insertKolibri = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const opening = indexedDB.open('mid-2000-pc', 1);
        opening.onsuccess = () => {
          const store = opening.result.transaction('disk', 'readwrite').objectStore('disk');
          const reading = store.get('disk');
          reading.onsuccess = () => {
            const disk = reading.result as { media: { kind: string; isInserted: boolean; root: unknown }[] };
            const node = { id: 'k', createdAt: 0, modifiedAt: 0 };
            const kernel = { ...node, name: 'KERNEL.MNT', type: 'file', content: 'builtin:kolibri/KERNEL.MNT/1', size: 1 };
            Object.assign(disk.media.find(({ kind }) => kind === 'floppy')!, { isInserted: true, root: { ...node, id: 'a', name: '', type: 'folder', children: [kernel] } });
            store.put(disk, 'disk').onsuccess = () => {
              opening.result.close();
              resolve();
            };
          };
        };
      })
  );

test('un fichier du démarrage manque : la page se recharge toute seule', async ({ page }) => {
  const seen = await lose(page, START, 1);
  await page.goto('/');
  await expect(bios(page)).toBeVisible();
  expect(seen.loads).toBe(2);
});

test('le tout premier fichier manque toujours : la page le dit, et Entrée réessaie', async ({ page, request }) => {
  const [, entry] = (await (await request.get('/')).text()).match(/src="(\/assets\/[^"]+\.js)"/)!;
  const seen = await lose(page, `**${entry}`, 4);
  await page.goto('/');
  await expect(failure(page)).toContainText("un de ses fichiers n'est pas arrivé", { timeout: 30_000 });
  expect(seen.loads).toBe(3);

  // Encore raté : le message revient, sans autre rechargement.
  await page.keyboard.press('Enter');
  await expect(failure(page)).toHaveCount(0);
  await expect(failure(page)).toBeVisible();
  expect(seen.loads).toBe(4);

  await page.keyboard.press('Enter');
  await expect(bios(page)).toBeVisible();
});

test('sans connexion, la page le dit aussitôt et se recharge quand elle revient', async ({ page, context }) => {
  const seen = await lose(page, START, 1, async (route) => {
    await context.setOffline(true);
    await route.abort('internetdisconnected');
  });
  await page.goto('/');
  await expect(failure(page)).toBeVisible();
  expect(seen.loads).toBe(1);
  await context.setOffline(false);
  await expect(bios(page)).toBeVisible();
});

test('la disquette de Julien ne peut pas se charger : la page se recharge et le PC redémarre', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => readDisk(page)).toContain('"media"');
  await insertKolibri(page);
  await page.reload();
  const seen = await lose(page, /\/assets\/Kolibri-[^/]+\.js$/, 0);
  await expect(bios(page)).toBeVisible();
  await expect(async () => {
    await page.keyboard.press('Enter');
    expect(seen.loads).toBe(1);
  }).toPass();
  await expect(page.locator('#root > *')).not.toHaveCount(0);
});

test('le fichier d’un programme n’est plus sur le site : Windows le dit, et redémarre en rechargeant la page', async ({ xp, page }) => {
  const seen = await lose(page, /\/assets\/app-notepad-[^/]+\.js$/, 0);
  // Une autre version est en ligne : son premier fichier a un autre nom.
  await page.route('/', (route) => (route.request().isNavigationRequest() ? route.continue() : route.fulfill({ body: '<script src="/assets/index-suivante.js">' })));
  const message = xp.dialog('Composant introuvable');
  await xp.run('notepad');
  await expect(message).toContainText('le site a été mis à jour');
  await message.getByRole('button', { name: 'Annuler' }).click();
  await expect(message).toHaveCount(0);
  await page.clock.runFor(5000);
  await expect(xp.taskbar).toBeVisible();
  expect(seen.loads).toBe(0);

  await xp.run('notepad');
  await message.getByRole('button', { name: 'Recharger la page' }).click();
  // Windows s'arrête d'abord ; la page se recharge avant le BIOS.
  await expect.poll(() => seen.loads, { timeout: 30_000 }).toBe(1);
  await expect(bios(page)).toBeVisible();
});

test('sans connexion, Windows ne propose pas de recharger la page, qui disparaîtrait', async ({ xp, context }) => {
  await context.setOffline(true);
  await xp.run('notepad');
  const message = xp.dialog('Composant introuvable');
  await expect(message).toContainText('le site ne répond pas');
  await expect(message.getByRole('button', { name: 'Recharger la page' })).toHaveCount(0);
  await message.getByRole('button', { name: 'OK' }).click();
  await expect(message).toHaveCount(0);
  await expect(xp.taskbar).toBeVisible();
});

test('les feuilles de style d’un programme ont manqué une fois : elles sont redemandées', async ({ xp, page }) => {
  await page.route('**/*.css', notFound);
  await xp.run('calc');
  const message = xp.dialog('Composant introuvable');
  await expect(message).toContainText('Réessayez');
  await message.getByRole('button', { name: 'Annuler' }).click();
  await page.unroute('**/*.css');
  await xp.run('calc');
  // Sans elles, les touches se suivent en une ligne de texte.
  const calculator = xp.window('Calculatrice');
  const [seven, four] = await Promise.all(['7', '4'].map((digit) => calculator.getByRole('button', { name: digit, exact: true }).boundingBox()));
  expect(four!.y).toBeGreaterThan(seven!.y + seven!.height);
  expect(four!.x).toBe(seven!.x);
});

test('Bureau à distance : l’autre ordinateur ne peut pas se charger, la connexion est perdue', async ({ page }) => {
  const xp = new XpDesktop(page);
  await xp.boot();
  await page.route(START, (route) => (route.request().frame() === page.mainFrame() ? route.continue() : notFound(route)));
  await xp.run('mstsc');
  await xp.window('Connexion Bureau à distance').getByRole('textbox', { name: 'Ordinateur' }).fill('salon');
  await page.keyboard.press('Enter');
  await expect(xp.dialog('Ouverture de session Windows')).toBeVisible({ timeout: 15_000 });
  await page.keyboard.press('Enter');
  await expect(xp.dialog('Bureau à distance déconnecté')).toContainText('a été interrompue', { timeout: 15_000 });
});

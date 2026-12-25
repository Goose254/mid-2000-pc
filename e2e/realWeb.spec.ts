import type { Locator, Page } from '@playwright/test';
import { expect, test, XpDesktop } from './fixtures';

const TITLE = 'Microsoft Internet Explorer';

/** Une fausse archive : les tests ne dérangent pas la vraie. Rend les demandes reçues. */
const fakeArchive = async (page: Page, answers: Record<string, string | null> = {}): Promise<string[]> => {
  const asked: string[] = [];
  await page.context().route('https://archive.org/wayback/available**', (route) => {
    const { searchParams } = new URL(route.request().url());
    const { hostname } = new URL(searchParams.get('url')!);
    const wanted = searchParams.get('timestamp')!;
    asked.push(`${hostname} ${wanted.slice(0, 8)}`);
    const timestamp = hostname in answers ? answers[hostname] : `${wanted.slice(0, 4)}1226045311`;
    const closest = timestamp && { available: true, status: '200', timestamp };
    return route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { archived_snapshots: closest ? { closest } : {} } });
  });
  await page.context().route('https://web.archive.org/**', (route) => {
    const address = route.request().url().replace(/^.*?if_\//, '');
    if (address === 'http://cadres.example.com/') return route.fulfill({ contentType: 'text/html', body: '<frameset cols="150,*"><frame src="menu.htm"><frame name="page" src="accueil.htm"></frameset>' });
    return route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: `<title>${address}</title><body style="background:#ffc;height:900px"><h1>${address}</h1><a href="suite.htm">La suite</a> <a href="http://ailleurs.example.com/" target="_top">Sortir du cadre</a><form action="cherche"><input name="q"><input type="submit" value="Chercher"></form><p id="essai">sans script</p><script>document.getElementById('essai').textContent = 'avec script'</script></body>`,
    });
  });
  return asked;
};

/** Ouvre une vraie adresse, et accepte qu'elle parte chez archive.org. */
const open = async (xp: XpDesktop, address: string) => {
  await xp.run(address);
  await xp.dialog('Alerte de sécurité').getByRole('button', { name: 'Oui' }).click();
  return xp.window(TITLE);
};

const frameOf = (page: Page) => page.frameLocator('iframe[data-foreign]');

test('une vraie adresse : la question d’abord, puis la page du même jour en 2005', async ({ xp, page }) => {
  const asked = await fakeArchive(page);
  await xp.run('www.google.fr');
  const question = xp.dialog('Alerte de sécurité');
  await expect(question).toContainText('seront envoyées à archive.org');
  await question.getByRole('button', { name: 'Non' }).click();
  const browser = xp.window(TITLE);
  await expect(browser.getByRole('heading', { name: "Impossible d'afficher la page" })).toBeVisible();
  expect(asked).toEqual([]);

  await browser.getByRole('button', { name: 'Actualiser', exact: true }).last().click();
  await question.getByRole('button', { name: 'Oui' }).click();
  await expect(frameOf(page).getByRole('heading', { name: 'http://www.google.fr/' })).toBeVisible();
  await expect(browser.getByRole('status')).toHaveText('Page du 26 décembre 2005, gardée par archive.org');
  await expect(xp.titleBar(browser)).toContainText('http://www.google.fr/ - Microsoft Internet Explorer');
  const today = new Date();
  expect(asked).toEqual([`www.google.fr 2005${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`]);

  // La réponse vaut pour les suivantes ; une adresse d'aujourd'hui s'écrit comme alors.
  const address = browser.getByRole('textbox', { name: 'Adresse' });
  await address.fill('https://www.voila.fr/meteo');
  await address.press('Enter');
  await expect(frameOf(page).getByRole('heading', { name: 'http://www.voila.fr/meteo' })).toBeVisible();
  await expect(question).toHaveCount(0);
});

test('les liens d’une vraie page se suivent, « Précédente » y revient, et rien n’en sort', async ({ xp, page }) => {
  await fakeArchive(page);
  const browser = await open(xp, 'www.google.fr');
  const frame = frameOf(page);
  const back = browser.getByRole('button', { name: 'Précédente', exact: true }).first();
  await expect(frame.getByRole('heading', { name: 'http://www.google.fr/' })).toBeVisible();
  await expect(back).toBeDisabled();

  await frame.getByRole('link', { name: 'La suite' }).click();
  await expect(frame.getByRole('heading', { name: 'http://www.google.fr/suite.htm' })).toBeVisible();
  await expect(back).toBeEnabled();
  await back.click();
  await expect(frame.getByRole('heading', { name: 'http://www.google.fr/', exact: true })).toBeVisible();
  await expect(back).toBeDisabled();
  await browser.getByRole('button', { name: 'Suivante', exact: true }).click();
  await expect(frame.getByRole('heading', { name: 'http://www.google.fr/suite.htm' })).toBeVisible();

  // Ni un formulaire, ni un lien qui vise la page entière.
  await frame.getByRole('textbox').fill('mot de passe');
  await frame.getByRole('button', { name: 'Chercher' }).click();
  await frame.getByRole('link', { name: 'Sortir du cadre' }).click();
  await page.waitForTimeout(500);
  await expect(frame.getByRole('heading', { name: 'http://www.google.fr/suite.htm' })).toBeVisible();
  await expect(xp.taskbar).toBeVisible();

  // Un clic dedans, que seul le focus trahit : la fenêtre passe devant, le menu Démarrer se ferme.
  await xp.run('calc');
  const heightOf = (window: Locator) => window.evaluate((element) => Number(getComputedStyle(element).zIndex));
  await expect.poll(async () => (await heightOf(xp.window('Calculatrice'))) > (await heightOf(browser))).toBe(true);
  await xp.startButton.click();
  await expect(page.getByRole('button', { name: 'Fermer la session' })).toBeVisible();
  const box = (await page.locator('iframe[data-foreign]').boundingBox())!;
  await page.mouse.click(box.x + box.width - 20, box.y + box.height - 20);
  await expect(page.getByRole('button', { name: 'Fermer la session' })).toHaveCount(0);
  await expect.poll(async () => (await heightOf(browser)) > (await heightOf(xp.window('Calculatrice')))).toBe(true);
});

test('les scripts d’une vraie page attendent qu’on les demande dans la barre d’informations', async ({ xp, page }) => {
  await fakeArchive(page);
  const browser = await open(xp, 'www.google.fr');
  await expect(frameOf(page).getByText('sans script')).toBeVisible();
  await browser.getByRole('alert').click();
  await xp.menuItem('Activer les scripts de cette page').click();
  await expect(frameOf(page).getByText('avec script')).toBeVisible();
  await expect(browser.getByRole('alert')).toHaveCount(0);
  await expect(browser.getByRole('button', { name: 'Précédente', exact: true }).first()).toBeDisabled();
});

test('l’archive refuse la connexion : Internet Explorer le dit, à la place du vrai navigateur', async ({ xp, page }) => {
  await fakeArchive(page);
  await page.context().route('https://web.archive.org/**', (route) => route.abort('connectionrefused'));
  const browser = await open(xp, 'www.google.fr');
  await expect(browser.getByText('La Wayback Machine, qui garde les copies d\'époque, ne répond pas.')).toBeVisible();
  await expect(page.locator('iframe[data-foreign]')).toHaveCount(0);
});

test('dans une page en cadres, « Précédente » revient au cadre d’avant', async ({ xp, page }) => {
  await fakeArchive(page);
  const browser = await open(xp, 'http://cadres.example.com/');
  const back = browser.getByRole('button', { name: 'Précédente', exact: true }).first();
  const inner = frameOf(page).frameLocator('frame[name=page]');
  await expect(inner.getByRole('heading')).toHaveText('http://cadres.example.com/accueil.htm');
  await expect(browser.getByRole('alert')).toContainText('faite de plusieurs cadres');
  await expect(back).toBeDisabled();
  await inner.getByRole('link', { name: 'La suite' }).click();
  await expect(inner.getByRole('heading')).toHaveText('http://cadres.example.com/suite.htm');
  await back.click();
  await expect(inner.getByRole('heading')).toHaveText('http://cadres.example.com/accueil.htm');
  await expect(back).toBeDisabled();
});

test('au-dessus d’une vraie page, le bouton « précédent » de la souris ne quitte pas la simulation', async ({ xp, page }) => {
  await fakeArchive(page);
  await xp.run('www.toile2000.pc');
  const browser = xp.window(TITLE);
  await browser.getByRole('link', { name: 'Google' }).click();
  await xp.dialog('Alerte de sécurité').getByRole('button', { name: 'Oui' }).click();
  await expect(frameOf(page).getByRole('heading', { name: 'http://www.google.fr/' })).toBeVisible();

  const box = (await page.locator('iframe[data-foreign]').boundingBox())!;
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2, button: 'back' as const, clickCount: 1 };
  await page.mouse.move(at.x, at.y);
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchMouseEvent', { ...at, type: 'mousePressed' });
  await session.send('Input.dispatchMouseEvent', { ...at, type: 'mouseReleased' });
  await expect(browser.getByText('À la une')).toBeVisible();
  await expect(xp.taskbar).toBeVisible();
});

test('un site qui n’existe pas encore : l’horloge du PC, ou la copie la plus proche', async ({ xp, page }) => {
  const asked = await fakeArchive(page, { 'github.com': '20080514210148', 'www.nullepart.example.com': null });
  const browser = await open(xp, 'http://github.com/');
  await expect(browser.getByText("n'est pas encore née")).toBeVisible();
  await browser.getByRole('button', { name: 'la copie la plus proche' }).click();
  await expect(frameOf(page).getByRole('heading', { name: 'http://github.com/' })).toBeVisible();
  await expect(browser.getByRole('status')).toHaveText('Page du 14 mai 2008, gardée par archive.org');

  const address = browser.getByRole('textbox', { name: 'Adresse' });
  await address.fill('www.nullepart.example.com');
  await address.press('Enter');
  await expect(browser.getByText("n'a laissé aucune trace")).toBeVisible();

  // Le Web suit l'horloge du PC.
  await xp.run('timedate.cpl');
  const clock = xp.window('Propriétés de Date et heure');
  await clock.getByRole('spinbutton', { name: 'Année' }).fill('1999');
  await clock.getByRole('button', { name: 'OK' }).click();
  await address.fill('www.google.fr');
  await address.press('Enter');
  await expect(frameOf(page).getByRole('heading', { name: 'http://www.google.fr/' })).toBeVisible();
  await expect(browser.getByRole('status')).toHaveText('Page du 26 décembre 1999, gardée par archive.org');
  expect(asked.at(-1)).toMatch(/^www\.google\.fr 1999/);
});

import { expect, test, type Page } from '@playwright/test';
import { readDisk, XpDesktop } from './fixtures';

const screen = (page: Page) => page.locator('[data-text-screen]');

// Des minutes de démarrage et d'installation à dérouler, écran par écran.
test.beforeEach(() => test.slow());

/** Fait avancer l'horloge jusqu'à ce que l'écran montre ce texte. */
const waitFor = async (page: Page, text: RegExp, step = 500) => {
  for (let count = 0; count < 160 && !text.test(await screen(page).innerText().catch(() => '')); count += 1) await page.clock.runFor(step);
  await expect(screen(page)).toContainText(text);
};

const press = async (page: Page, ...keys: string[]) => {
  for (const key of keys) {
    await page.keyboard.press(key);
    await page.clock.runFor(50);
  }
};

const enter = async (page: Page, line: string) => {
  await page.keyboard.type(line);
  await press(page, 'Enter');
};

const insert = async (page: Page, drive: string, disc: string) => {
  const front = page.getByRole('button', { name: 'Façade du PC' });
  await front.click();
  await page.getByRole('button', { name: drive }).click();
  await page.getByRole('button', { name: disc }).click();
  await front.click();
};

const start = async (page: Page) => {
  await page.clock.install();
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
};

const bootFromCd = async (page: Page) => {
  await insert(page, 'Lecteur de CD', 'CD de Windows XP Professionnel');
  await press(page, 'F12');
  await waitFor(page, /select boot device/);
  await press(page, 'ArrowDown', 'ArrowDown', 'Enter');
  await waitFor(page, /CD-ROM/);
  await press(page, 'Enter');
  await waitFor(page, /Bienvenue/);
};

const untilVisible = async (page: Page, target: ReturnType<Page['locator']>, seconds = 90) => {
  for (let second = 0; second < seconds && !(await target.isVisible()); second += 1) await page.clock.runFor(1000);
  await expect(target).toBeVisible();
};

test('sans hal.dll Windows ne démarre plus, et la Console de récupération le remet', async ({ page }) => {
  const xp = new XpDesktop(page);
  await xp.boot();
  await xp.run('cmd');
  await expect(xp.window('Invite de commandes')).toBeVisible();
  await page.keyboard.type('del C:\\WINDOWS\\system32\\hal.dll');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1500);
  await page.reload();
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
  await waitFor(page, /system32\\hal\.dll/);

  await page.getByRole('button', { name: 'Façade du PC' }).click();
  await page.getByRole('button', { name: 'Reset' }).click();
  await page.getByRole('button', { name: 'Façade du PC' }).click();
  await bootFromCd(page);
  await press(page, 'r');
  await waitFor(page, /Sur quelle installation/);
  await enter(page, '1');
  await waitFor(page, /mot de passe/i);
  await enter(page, '');
  await enter(page, 'cd system32');
  await enter(page, 'expand d:\\i386\\hal.dl_');
  await enter(page, 'exit');
  await untilVisible(page, page.locator('[data-logon-account]').first());
});

test('Windows se réinstalle depuis le CD sur une partition neuve', async ({ page }) => {
  await start(page);
  await bootFromCd(page);
  await press(page, 'Enter', 'F8');
  await waitFor(page, /est endommagée/);
  await press(page, 'Escape', 's', 'Enter', 's');
  await expect(screen(page)).toContainText('Espace non partitionné');
  await press(page, 'Enter', 'ArrowDown', 'Enter');
  await waitFor(page, /redémarrera dans/);
  await Promise.all([page.waitForEvent('load'), page.keyboard.press('Enter')]);

  const next = page.getByRole('button', { name: 'Suivant >' });
  await untilVisible(page, next);
  await next.click();
  await next.click();
  await expect(page.getByRole('alertdialog')).toContainText('Vous devez entrer un nom');
  await page.getByRole('button', { name: 'OK' }).click();
  await page.getByLabel('Nom :').fill('Camille');
  await next.click();
  await page.getByLabel('Groupe 1 de la clé').fill('ABCDE-12345-FGHIJ-67890-KLMNO');
  await next.click();
  await expect(page.getByLabel('Nom de l\'ordinateur :')).toHaveValue(/^CAMILLE-/);
  await next.click();
  await next.click();
  await untilVisible(page, page.getByRole('dialog', { name: 'Paramètres de gestion de réseau' }));
  await next.click();

  const first = page.getByRole('form', { name: 'Premier démarrage de Windows' });
  await untilVisible(page, first, 150);
  await first.getByRole('button', { name: 'Suivant' }).click();
  await first.getByRole('button', { name: 'Suivant' }).click();
  await expect(page.getByLabel('Votre nom :')).toHaveValue('Camille');
  await page.getByLabel('2e utilisateur :').fill('Alex');
  await first.getByRole('button', { name: 'Suivant' }).click();
  await first.getByRole('button', { name: 'Terminer' }).click();
  await expect(page.locator('[data-logon-account]')).toHaveCount(2);

  // La partition choisie était en FAT : l'Explorateur le sait.
  const xp = new XpDesktop(page);
  await xp.logon();
  await page.clock.resume();
  await xp.run('winver');
  await expect(xp.window('À propos de Windows')).toContainText('Camille');
});

test('une disquette MS-DOS démarre sur A:, qui ne lit pas un disque NTFS', async ({ page }) => {
  const xp = new XpDesktop(page);
  await xp.boot();
  await xp.openIcon('Poste de travail');
  await xp.window('Poste de travail').locator('[data-itemkey]').filter({ hasText: '(A:)' }).dblclick();
  await xp.window('Insérer un disque').getByText('Disquette neuve').dblclick();
  const format = xp.window('Formatage Disquette 3½ (A:)');
  await format.getByText('Créer une disquette').click();
  await format.getByRole('button', { name: 'Démarrer' }).click();
  await xp.dialog().getByRole('button', { name: 'OK' }).click();
  await page.clock.runFor(30_000);
  await expect.poll(() => readDisk(page)).toContain('COMMAND.COM');

  await page.reload();
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
  await waitFor(page, /A:\\>/);
  await enter(page, 'c:');
  await expect(screen(page)).toContainText('Invalid drive specification');
  await enter(page, 'dir');
  await expect(screen(page)).toContainText('bytes free');
});

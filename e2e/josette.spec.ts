import type { Page } from '@playwright/test';
import { expect, test, type XpDesktop } from './fixtures';
import { removeFromControlPanel } from './installs';

/** L'ordinateur démarre ou s'éteint : on accélère l'horloge jusqu'à ce que `isReady` soit vrai. */
const forward = async (page: Page, isReady: () => Promise<boolean>) => {
  for (let second = 0; second < 90 && !(await isReady()); second += 1) await page.clock.runFor(1000);
  expect(await isReady()).toBe(true);
};
const account = (page: Page) => page.locator('[class*=accountTile]').first();
const herTower = (page: Page) => page.getByRole('complementary', { name: "L'ordinateur de Mamie Josette" });
const ownTower = (page: Page) => page.getByRole('complementary', { name: 'Votre ordinateur' });

const powerOff = async (xp: XpDesktop, page: Page) => {
  await xp.run('shutdown -s -t 0');
  // Chez soi, on recule devant le bureau ; chez elle, l'écran dit qu'on peut éteindre.
  const isOff = page.locator('[data-desk]').or(page.getByText('Vous pouvez maintenant éteindre'));
  await forward(page, async () => (await isOff.count()) > 0);
  await expect(page.locator('[data-desk][data-phase=sitting]').or(page.getByText('Vous pouvez maintenant éteindre'))).toBeVisible({ timeout: 15_000 });
};
const plugHers = async (page: Page) => {
  await herTower(page).getByRole('button').click();
  await page.getByRole('button', { name: "Brancher l'écran sur sa tour" }).click();
  await page.waitForURL(/\?pc=josette/);
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
};
/** L'écran bleu, puis le mode sans échec, trois lignes au-dessus du choix proposé. */
const toSafeMode = async (xp: XpDesktop, page: Page) => {
  await forward(page, () => page.getByText('Mode sans échec', { exact: true }).isVisible());
  for (let row = 0; row < 3; row += 1) await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await forward(page, () => account(page).isVisible());
  await xp.logon();
};
const giveBack = async (page: Page) => {
  await ownTower(page).getByRole('button').click();
  await page.getByRole('button', { name: "Rendre l'ordinateur à Mamie Josette" }).click();
  await page.waitForURL((url) => !url.search);
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
};
/** Sa dernière lettre, une fois le courrier relevé. */
const readLetter = async (xp: XpDesktop, page: Page, subject: string) => {
  await forward(page, () => account(page).isVisible());
  await xp.logon();
  await page.clock.runFor(60_000);
  await xp.run('msimn');
  const mail = xp.window('Outlook Express');
  await mail.getByRole('button', { name: /Envoyer\/Recevoir/ }).first().click();
  await page.clock.runFor(5000);
  await mail.getByRole('button', { name: /non lus? dans votre Boîte de réception/ }).click();
  await mail.getByText(subject).first().click();
  return mail;
};

test('réparé avec les outils de Windows, l’ordinateur de Mamie Josette lui revient', async ({ xp, page }) => {
  test.setTimeout(120_000);
  await powerOff(xp, page);
  await plugHers(page);
  await toSafeMode(xp, page);

  await xp.run('devmgmt.msc');
  await xp.window('Gestionnaire de périphériques').getByText('Cartes graphiques').dblclick();
  await xp.window('Gestionnaire de périphériques').getByText('NVIDIA GeForce 7800 GTX').dblclick();
  const card = xp.dialog('Propriétés de NVIDIA GeForce 7800 GTX');
  await card.getByRole('tab', { name: 'Pilote' }).click();
  await card.getByRole('button', { name: 'Revenir à la version précédente' }).click();
  await xp.dialog('Revenir à la version précédente').getByRole('button', { name: 'Oui' }).click();
  await xp.dialog('Modification des paramètres système').getByRole('button', { name: 'Non' }).click();
  await card.getByRole('button', { name: 'OK' }).click();

  await xp.run('cmd');
  const type = async (line: string) => {
    await page.keyboard.type(line);
    await page.keyboard.press('Enter');
  };
  await expect(xp.window('Invite de commandes')).toBeVisible();
  await type('cd "C:\\KEVIN\\sauvegarde\\trucs de mamie"');
  await type('move *.jpg "C:\\Mes documents\\Mes images"');
  await type('del C:\\WINDOWS\\chtsrv.exe');
  await type('exit');

  await xp.run('msconfig');
  const config = xp.window('Utilitaire de configuration système');
  await config.getByRole('tab', { name: 'Démarrage' }).click();
  await config.getByText('AntiVirus Titan 2006').click();
  await config.getByText('ConfortWeb', { exact: true }).click();
  await config.getByRole('button', { name: 'OK' }).click();
  await xp.dialog().getByRole('button', { name: 'Redémarrer', exact: true }).click();

  // Plus d'écran bleu ni de fenêtres : l'oiseau, et les barres d'outils à retirer.
  await forward(page, () => account(page).isVisible());
  await xp.logon();
  await expect(page.getByRole('button', { name: /Oiseau du quart d'heure/ })).toBeVisible();
  await page.clock.runFor(30_000);
  await expect(xp.windows).toHaveCount(0);
  await xp.run('iexplore');
  const browser = xp.window('Microsoft Internet Explorer');
  await expect(browser.getByRole('toolbar', { name: 'Smileyland' })).toBeVisible();
  await expect(page.getByText('Il trouve avant que vous cherchiez !', { exact: true })).toBeVisible();
  for (const name of ['Cherche-Tout Barre', 'Smileyland', 'Astro-Météo']) {
    const remover = await removeFromControlPanel(xp, name);
    await remover.getByRole('button', { name: 'Oui' }).click();
    await expect(remover.getByText('a été retiré de votre ordinateur')).toBeVisible();
    await remover.getByRole('button', { name: 'OK' }).click();
    await xp.close(xp.window('Ajouter ou supprimer des programmes'));
  }
  await expect(browser.getByRole('toolbar', { name: 'Smileyland' })).toHaveCount(0);
  await xp.run('inetcpl.cpl');
  const options = xp.window('Propriétés de Internet');
  await options.getByRole('button', { name: 'Par défaut' }).click();
  await options.getByRole('button', { name: 'OK' }).click();

  // Le son, l'imprimante, le fond d'écran et la souris restent comme Kévin les a laissés : elle le remarquera.
  await powerOff(xp, page);
  await giveBack(page);
  const mail = await readLetter(xp, page, 'IL MARCHE !!!');
  await expect(mail).toContainText('TON GRAND-PÈRE TROUVE ÇA TRÈS BIEN');
  await expect(mail).toContainText('J\'AI POSÉ UN NAPPERON');
  await expect(mail).not.toContainText('LE PETIT OISEAU EST PARTI');
  await expect(mail).toContainText('MINOU TE REMERCIE.jpg');
  await powerOff(xp, page);
  await expect(herTower(page)).toHaveCount(0);
});

test('rendu encore malade, il revient à côté du bureau', async ({ xp, page }) => {
  test.setTimeout(90_000);
  await powerOff(xp, page);
  await plugHers(page);
  await page.getByRole('button', { name: 'Façade du PC' }).click();
  await page.getByRole('button', { name: 'Arrêt' }).click();
  await giveBack(page);
  const mail = await readLetter(xp, page, 'TON GRAND-PÈRE TE LE RAPPORTE');
  await expect(mail).toContainText('IL NE VA PAS JUSQU\'À LA PAGE OÙ IL Y A MON NOM');
  await expect(mail.getByText('MON ORDINATEUR').first()).toBeVisible();
  await powerOff(xp, page);
  await expect(herTower(page)).toBeVisible();
});

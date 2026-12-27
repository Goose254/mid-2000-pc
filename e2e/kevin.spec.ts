import type { Page } from '@playwright/test';
import { expect, test, XpDesktop } from './fixtures';

// Deux ordinateurs à la fois : le double de temps, sur la CI surtout.
test.slow();

const SHOTS = process.env.KEVIN_SHOTS;
const shoot = async (page: Page, name: string) => void (SHOTS && (await page.screenshot({ path: `${SHOTS}/${name}.png` })));

/** Ouvre le courrier et relève ce que Kévin a écrit. */
const openLetter = async (xp: XpDesktop, subject: string) => {
  const mail = xp.window('Outlook Express');
  await mail.getByRole('button', { name: /Envoyer\/Recevoir/ }).first().click();
  await mail.getByText(subject).first().click({ timeout: 15_000 });
  return mail;
};

/** S'assoit devant l'ordinateur de Kévin, depuis sa lettre. */
const takeSeat = async (xp: XpDesktop): Promise<XpDesktop> => {
  const { page } = xp;
  await xp.run('msimn');
  await xp.window('Outlook Express').getByRole('button', { name: /non lus? dans votre Boîte de réception/ }).click();
  const mail = await openLetter(xp, 'AU SECOURS mon père rentre');
  await shoot(page, 'lettre');
  const [his] = await Promise.all([page.waitForEvent('popup'), mail.getByRole('button', { name: "S'occuper du PC de Kévin" }).click()]);
  await expect(his).toHaveURL(/\?pc=kevin$/, { timeout: 20_000 });
  await expect(his.getByRole('img', { name: 'BIOS' })).toBeVisible();
  const seat = new XpDesktop(his);
  const account = his.locator('[class*=accountTile]').first();
  for (let second = 0; second < 60 && !(await account.isVisible()); second += 1) await his.clock.runFor(1000);
  await seat.logon();
  await his.clock.resume();
  await expect(seat.window('PAPA.EXE')).toContainText(/19:\d\d|20:00/);
  return seat;
};

/** Son père arrive : on ferme les messages de Kévin, sauf si l'on veut qu'il les voie. */
const letHimIn = async ({ page }: XpDesktop) => {
  const message = page.getByRole('dialog', { name: 'Service Affichage des messages' });
  await expect(message).toBeVisible({ timeout: 15_000 });
  await message.getByRole('button', { name: 'OK' }).click();
  await page.getByRole('button', { name: "C'est bon, il peut venir" }).click();
  await message.getByRole('button', { name: 'OK' }).click();
  await expect(message).toHaveCount(0);
  await page.clock.runFor(16_000);
  await expect(page.getByText('Bon. Voyons ça.')).toBeVisible({ timeout: 15_000 });
};

/** Laisse son père regarder, en accélérant l'horloge, et rend tout ce qu'il a dit. */
const listen = async (page: Page): Promise<string[]> => {
  const said: string[] = [];
  const home = page.getByRole('button', { name: 'Rentrer chez vous' });
  const line = page.locator('[data-visit] p[aria-live]');
  while (!(await home.isVisible())) {
    const text = (await line.textContent({ timeout: 500 }).catch(() => null))?.replace('Le père de Kévin', '') ?? '';
    if (text !== '' && said.at(-1) !== text) {
      said.push(text);
      await shoot(page, `scene-${String(said.length).padStart(2, '0')}`);
    }
    // Pas plus vite : ses fenêtres se chargent pour de vrai.
    await page.clock.runFor(300);
  }
  return said;
};

const type = async (page: Page, line: string) => {
  await page.keyboard.type(line);
  await page.keyboard.press('Enter');
};

test('rien n’est rangé : le père de Kévin trouve tout, et Kévin redonne sa place', async ({ xp, page }) => {
  test.setTimeout(150_000);
  const seat = await takeSeat(xp);
  await letHimIn(seat);
  const said = await listen(seat.page);
  expect(said).toEqual([
    'Bon. Voyons ça.',
    "« Interdit aux parents ». C'est noté.",
    '« Lis-moi vite ». Je lis.',
    '« À virer. » Ah oui, quand même.',
    'Et là-dedans ?',
    "Un mot d'excuse. De moi. Je n'écris pas « distingués » comme ça.",
    'DOOM. Tiens.',
    '« Recherche : doom codes invincible ».',
    'Des codes. Il en faut, pour la houille blanche ?',
    '16 en maths ? Et le 1 est plus gras que le 6.',
    "L'exposé, maintenant.",
    'Il y en a 3. Ils sont tous finals.',
    '« Comme la houille mais blanche. » Trois jours.',
    'KÉVIN ! Tu peux venir voir ?',
  ]);
  await shoot(seat.page, 'fin');
  await Promise.all([seat.page.waitForEvent('close'), seat.page.getByRole('button', { name: 'Rentrer chez vous' }).click()]);
  await page.clock.fastForward(120_000);
  const mail = await openLetter(xp, "PRIVÉ D'ORDI");
  await expect(mail).toContainText('avec la voix qu');
  await expect(mail.getByRole('button', { name: "S'occuper du PC de Kévin" })).toBeVisible();
});

test('rien n’est caché et l’exposé est fini : le père de Kévin joue à DOOM', async ({ xp, page }) => {
  test.setTimeout(150_000);
  const seat = await takeSeat(xp);
  const his = seat.page;
  await his.getByRole('dialog', { name: 'Service Affichage des messages' }).getByRole('button', { name: 'OK' }).click({ timeout: 15_000 });

  await seat.openIcon('Corbeille');
  const bin = seat.window('Corbeille');
  await bin.locator('[data-itemkey]').filter({ hasText: 'bulletin' }).click({ button: 'right' });
  await seat.menuItem('Restaurer').click();
  await bin.getByText('Vider la Corbeille').click();
  await his.getByRole('button', { name: 'Oui' }).click();
  await seat.close(bin);

  await seat.run('cmd');
  await expect(seat.window('Invite de commandes')).toBeVisible();
  await type(his, 'cd "C:\\Mes documents"');
  await type(his, 'del "Mes images\\bulletin (nouveau).jpg"');
  await type(his, 'del "exposé final.rtf"');
  await type(his, 'del "exposé final VRAI.rtf"');
  await type(his, 'start "" "exposé final VRAI 2.rtf"');
  const essay = seat.window('exposé final VRAI 2');
  await essay.getByText('(à faire)').dblclick();
  await his.keyboard.press('Control+End');
  await his.keyboard.press('Shift+Home');
  await his.keyboard.type("Sans l'eau de la montagne, pas d'usine, pas de lumière et pas d'ordinateur.");
  await his.keyboard.press('Control+s');
  await seat.close(essay);
  await expect(essay).toHaveCount(0);
  await seat.close(seat.window('Invite de commandes'));

  await his.getByRole('button', { name: "C'est bon, il peut venir" }).click();
  await his.getByRole('dialog', { name: 'Service Affichage des messages' }).getByRole('button', { name: 'OK' }).click();
  await his.clock.runFor(16_000);
  await expect(his.getByText('Bon. Voyons ça.')).toBeVisible({ timeout: 15_000 });
  const said = await listen(his);
  expect(said).toContain("6 en maths. Bon. Il ne l'a pas caché.");
  expect(said.at(-1)).toBe('Voyons si je me souviens.');

  // Il a gardé la souris et le clavier : c'est lui qui lance le jeu.
  await expect(seat.window('DOOM')).toBeVisible({ timeout: 30_000 });
  await his.getByRole('button', { name: "Regarder l'écran" }).click();
  if (SHOTS) {
    for (let shot = 0; shot < 6; shot += 1) {
      await his.waitForTimeout(2500);
      await shoot(his, `doom-${shot}`);
    }
  }
  await Promise.all([his.waitForEvent('close'), his.getByRole('button', { name: 'Rentrer chez vous' }).click()]);
  await page.clock.fastForward(120_000);
  await expect(await openLetter(xp, 'mon père joue à DOOM')).toContainText('codes DOOM.txt');
});

test('sa page perso se modifie dans le Bloc-notes et part en ligne par ftp', async ({ xp, page }) => {
  const seat = await takeSeat(xp);
  const his = seat.page;
  await his.getByRole('dialog', { name: 'Service Affichage des messages' }).getByRole('button', { name: 'OK' }).click({ timeout: 15_000 });
  await seat.run('notepad "C:\\Mes documents\\mon site\\index.html"');
  const text = seat.window('index.html').getByRole('textbox');
  await expect(text).toHaveValue(/KÉVIN/);
  await text.fill('<html><head><title>PIXEL</title></head><body><h1>PIXEL A PRIS LE POUVOIR</h1></body></html>');
  await his.keyboard.press('Control+s');
  await seat.run('"C:\\Mes documents\\mon site\\mettre en ligne.bat"');
  const console = seat.window('Invite de commandes');
  await expect(console).toContainText('226 Transfer complete.');
  await shoot(his, 'ftp');

  await xp.run('http://membres.toile2000.pc/kevin/');
  await expect(xp.window('PIXEL').getByText('PIXEL A PRIS LE POUVOIR')).toBeVisible();
  await xp.close(xp.window('PIXEL'));
  await page.clock.fastForward(240_000);
  await expect(await openLetter(xp, 'QUI A TOUCHÉ À MON SITE')).toContainText('Kévin, webmaster');
});

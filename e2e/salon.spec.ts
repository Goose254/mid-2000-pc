import type { Page } from '@playwright/test';
import { expect, test, XpDesktop } from './fixtures';

// Deux ordinateurs à la fois : le double de temps, sur la CI surtout.
test.slow();

/** SALON dans un deuxième onglet, session ouverte ; il est resté allumé, sans démarrage à attendre. */
const openSalon = async (page: Page): Promise<XpDesktop> => {
  const other = await page.context().newPage();
  await other.goto('/');
  const salon = new XpDesktop(other);
  await other.locator('[class*=accountTile]').first().click();
  await expect(salon.taskbar).toBeVisible({ timeout: 15_000 });
  return salon;
};

test('Un deuxième onglet est SALON : les deux ordinateurs s’envoient des messages', async ({ xp, page }) => {
  const salon = await openSalon(page);
  await expect(salon.page).toHaveURL(/\?pc=salon$/);
  await expect(salon.icon('SALON et PC-2005')).toBeVisible();
  await expect(xp.icon('SALON et PC-2005')).toHaveCount(0);

  await xp.run('net send SALON "à table"');
  const message = salon.dialog('Service Affichage des messages');
  await expect(message).toContainText('Message de PC-2005 à SALON');
  await expect(message).toContainText('à table');
  await message.getByRole('button', { name: 'OK' }).click();
  await expect(message).toHaveCount(0);

  // Dans l'autre sens, le service est arrêté depuis le Service Pack 2.
  await salon.run('cmd');
  const prompt = salon.window('Invite de commandes');
  await expect(prompt).toBeVisible();
  await salon.page.keyboard.type('net send PC-2005 "oui"');
  await salon.page.keyboard.press('Enter');
  await expect(prompt).toContainText("L'alias est introuvable sur le réseau.");
  await salon.page.keyboard.type('ping pc-2005');
  await salon.page.keyboard.press('Enter');
  await expect(prompt).toContainText('Réponse de 192.168.1.10');
});

test('PC-2005 éteint SALON à distance, après un compte à rebours que l’on peut annuler', async ({ xp, page }) => {
  const salon = await openSalon(page);
  await xp.run('shutdown -s -m \\\\SALON -t 60 -c "Il est tard"');
  const notice = salon.dialog('Arrêt du système');
  await expect(notice).toContainText('PC-2005\\Utilisateur');
  await expect(notice).toContainText('Il est tard');
  await expect(notice.getByRole('timer')).toHaveText(/^00:00:5\d$/);
  await xp.run('shutdown -a -m \\\\SALON');
  await expect(notice).toHaveCount(0);

  await xp.run('shutdown -s -m \\\\SALON -t 1');
  await expect(salon.page.getByText("Windows va s'arrêter...")).toBeVisible({ timeout: 20_000 });
  await xp.run('cmd');
  await expect(xp.window('Invite de commandes')).toBeVisible();
  await page.keyboard.type('shutdown -s -m \\\\SALON');
  await page.keyboard.press('Enter');
  await expect(xp.window('Invite de commandes')).toContainText('SALON: Le chemin réseau n\'a pas été trouvé.(53)');
});

test('Le Bureau à distance ouvre le vrai bureau de SALON, avec ses programmes', async ({ xp, page }) => {
  const salon = await openSalon(page);
  await salon.run('notepad');
  await expect(salon.window('Bloc-notes')).toBeVisible();
  await salon.page.keyboard.type('Liste de courses');

  await xp.run('mstsc');
  await xp.window('Connexion Bureau à distance').getByRole('textbox', { name: 'Ordinateur' }).fill('salon');
  await page.keyboard.press('Enter');
  await expect(xp.dialog('Ouverture de session Windows')).toBeVisible({ timeout: 8000 });
  await page.keyboard.press('Enter');

  // Le texte tapé là-bas, jamais enregistré, est ici ; l'écran de SALON montre l'accueil.
  const screen = page.frameLocator('iframe');
  await expect(screen.locator('textarea')).toHaveValue('Liste de courses', { timeout: 15_000 });
  await expect(salon.page.locator('[class*=accountTile]').first()).toBeVisible();
  await screen.locator('textarea').press('End');
  await page.keyboard.type(' : pain');

  // Quelqu'un reprend SALON : il retrouve la session, et la fenêtre d'ici se ferme sur un message.
  await salon.page.locator('[class*=accountTile]').first().click();
  await expect(xp.dialog('Bureau à distance déconnecté')).toContainText("un autre utilisateur s'est connecté");
  await expect(salon.page.locator('textarea')).toHaveValue('Liste de courses : pain', { timeout: 15_000 });
});

test('Un dossier partagé : ce que l’un y écrit, l’autre le lit, et un lecteur réseau y mène', async ({ xp, page }) => {
  // SALON n'a pas encore sa page : on écrit directement sur son disque.
  await xp.run('\\\\SALON');
  const host = xp.window('SALON');
  await host.getByText('SharedDocs').dblclick();
  const shared = xp.window('SharedDocs sur SALON');
  await expect(shared.getByText('Courses')).toBeVisible();
  await xp.run('cmd');
  const prompt = xp.window('Invite de commandes');
  await expect(prompt).toBeVisible();
  await page.keyboard.type('echo pain de mie > \\\\SALON\\SharedDocs\\note.txt');
  await page.keyboard.press('Enter');
  await expect(shared.getByText('note', { exact: true })).toBeVisible();

  const salon = await openSalon(page);
  await salon.run('C:\\Documents and Settings\\All Users');
  const own = salon.window('Documents partagés');
  await expect(own.getByText('note', { exact: true })).toBeVisible();

  // Sa page ouverte, c'est elle qui écrit.
  await page.keyboard.type('net use Z: \\\\SALON\\SharedDocs');
  await page.keyboard.press('Enter');
  await expect(prompt).toContainText("La commande s'est terminée correctement.");
  await page.keyboard.type('md Z:\\Vacances');
  await page.keyboard.press('Enter');
  await expect(own.getByText('Vacances')).toBeVisible();
  await salon.run('\\\\PC-2005\\SharedDocs');
  await expect(salon.window('SharedDocs sur PC-2005').getByText('Musique partagée')).toBeVisible();

  // Le lecteur se retrouve au Poste de travail ; SALON éteint, il ne répond plus.
  await xp.openIcon('Poste de travail');
  const computer = xp.window('Poste de travail');
  await expect(computer.getByText("SharedDocs sur 'SALON' (Z:)")).toBeVisible();
  await xp.run('shutdown -s -m \\\\SALON -t 0');
  await expect(xp.dialog('SharedDocs sur SALON')).toContainText("n'est pas accessible", { timeout: 30_000 });
});

test('L’onglet « Partage » met un dossier sur le réseau, en lecture seule par défaut', async ({ xp, page }) => {
  const salon = await openSalon(page);
  await xp.run('cmd');
  await expect(xp.window('Invite de commandes')).toBeVisible();
  await page.keyboard.type('md C:\\Jeux');
  await page.keyboard.press('Enter');
  await xp.run('C:\\');
  await xp.window('Disque local (C:)').locator('[data-itemkey]').filter({ hasText: 'Jeux' }).click({ button: 'right' });
  await xp.menuItem('Partage et sécurité...').click();
  const properties = xp.dialog('Propriétés de Jeux');
  await properties.getByText('Partager ce dossier sur le réseau', { exact: true }).click();
  await expect(properties.getByRole('checkbox', { name: 'Partager ce dossier sur le réseau' })).toBeChecked();
  await expect(properties.getByRole('textbox', { name: 'Nom du partage' })).toHaveValue('Jeux');
  await properties.getByRole('button', { name: 'OK' }).click();

  // Le partage met un instant à se voir d'ici.
  await salon.run('\\\\PC-2005');
  await salon.window('PC-2005').getByText('Jeux', { exact: true }).dblclick();
  await expect(salon.window('Jeux sur PC-2005')).toBeVisible();
  await salon.run('cmd');
  const prompt = salon.window('Invite de commandes');
  await expect(prompt).toBeVisible();
  await salon.page.keyboard.type('md \\\\PC-2005\\Jeux\\essai');
  await salon.page.keyboard.press('Enter');
  await expect(prompt).toContainText('Accès refusé.');
});

test('« Conversation » : on appelle SALON, et chaque lettre arrive aussitôt', async ({ xp, page }) => {
  const salon = await openSalon(page);
  await xp.run('winchat');
  const chat = xp.window('Conversation');
  await chat.getByRole('button', { name: 'Numéroter' }).click();
  await xp.dialog('Sélectionner un ordinateur').getByRole('textbox').fill('salon');
  await page.keyboard.press('Enter');
  await expect(chat).toContainText('Appel de SALON ...');

  // La fenêtre s'est ouverte réduite, là-bas.
  await salon.taskbarButton('Conversation - [PC-2005]').click();
  const other = salon.window('Conversation');
  await expect(other).toContainText('PC-2005 vous appelle');
  await other.getByRole('button', { name: 'Décrocher' }).click();
  await expect(chat).toContainText('Connecté à SALON');
  await chat.getByRole('textbox', { name: 'Votre texte' }).pressSequentially('à tabl');
  await expect(other.getByRole('textbox', { name: 'Texte du correspondant' })).toHaveValue('à tabl');
  await other.getByRole('textbox', { name: 'Votre texte' }).pressSequentially('oui !');
  await expect(chat.getByRole('textbox', { name: 'Texte du correspondant' })).toHaveValue('oui !');
  await salon.close(other);
  await expect(chat).toContainText('SALON a raccroché');
});

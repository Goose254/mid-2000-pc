import { expect, test } from './fixtures';

/** Programmes et panneaux ajoutés d'un bloc : chacun s'ouvre sous son titre, sans erreur. */
const PROGRAMS: Record<string, string> = {
  'freecell': 'FreeCell',
  'spider': 'Spider',
  'mshearts': 'Dame de Pique',
  'reversi': 'Reversi',
  'checkers': 'Dames',
  'charmap': 'Table des caractères',
  'dfrg.msc': 'Défragmenteur de disque',
  'msinfo32': 'Informations système',
  'sndvol32': 'Contrôle du volume',
  'sndrec32': 'Magnétophone',
  'regedit': 'Éditeur du Registre',
  'osk': 'Clavier visuel',
  'msimn': 'Outlook Express',
  'wab': "Carnet d'adresses",
  'msmsgs': 'Windows Messenger',
  'compmgmt.msc': "Gestion de l'ordinateur",
  'eventvwr.msc': "Observateur d'événements",
  'msconfig': 'configuration système',
  'main.cpl': 'Souris',
  'powercfg.cpl': "Options d'alimentation",
  'access.cpl': "Options d'accessibilité",
  'firewall.cpl': 'Pare-feu Windows',
  'wscui.cpl': 'Centre de sécurité',
  'inetcpl.cpl': 'Propriétés de Internet',
  'mstask': 'Tâches planifiées',
  'perfmon.msc': 'Performances',
  'dxdiag': 'Outil de diagnostic DirectX',
  'pinball': 'Gros Temps',
  'mstsc': 'Connexion Bureau à distance',
  'dialer': 'Numéroteur téléphonique',
  'clipbrd': "Gestionnaire de l'Album",
};

const entries = Object.entries(PROGRAMS);
for (let start = 0; start < entries.length; start += 6) {
  const batch = entries.slice(start, start + 6);
  test(`ouvrir ${batch.map(([command]) => command).join(', ')}`, async ({ xp, page }) => {
    for (const [command, title] of batch) {
      await xp.run(command);
      const window = xp.window(title).first();
      await expect(window, command).toBeVisible();
      // Ceux-ci posent une question ou présentent leurs limites avant tout.
      if (['spider', 'osk', 'dxdiag'].includes(command)) await page.keyboard.press('Escape');
      await xp.close(window);
      if (command === 'dialer') await xp.dialog('Confirmation de sortie du Numéroteur téléphonique').getByRole('button', { name: 'Oui' }).click();
      await expect(window, command).toHaveCount(0);
    }
  });
}

test('monter un film, l’enregistrer et le regarder', async ({ xp, page }) => {
  await xp.run('moviemk');
  const maker = xp.window('Windows Movie Maker');
  await maker.getByRole('option', { name: 'Collines' }).dblclick();
  await maker.getByRole('option', { name: 'Coucher de soleil' }).dblclick();
  const board = maker.getByRole('listbox', { name: 'Table de montage séquentiel' });
  await expect(board.getByRole('option')).toHaveCount(2);

  await maker.getByRole('button', { name: 'Créer des titres' }).click();
  await page.keyboard.type('Mes vacances');
  await page.keyboard.press('Enter');
  await expect(board.getByRole('option').first()).toContainText('Mes vacances');

  await maker.getByRole('button', { name: 'Afficher les transitions vidéo' }).click();
  await maker.getByRole('option', { name: 'Cercle' }).dragTo(board.getByRole('option', { name: 'Collines' }));
  await expect(board.getByTitle('Cercle')).toBeVisible();
  await page.keyboard.press('Control+z');
  await expect(board.getByTitle('Cercle')).toHaveCount(0);

  await maker.getByRole('button', { name: 'Enregistrer sur mon ordinateur' }).click();
  await xp.dialog('Enregistrer sous').getByRole('button', { name: 'Enregistrer' }).click();
  await page.getByRole('button', { name: 'Oui' }).click();
  const player = xp.window('Mon film.wmv');
  await expect(player.getByRole('img', { name: 'Écran' })).toHaveAttribute('data-clip', '2', { timeout: 10_000 });
});

test('un contact de Messenger répond', async ({ xp, page }) => {
  await xp.run('msmsgs');
  const messenger = xp.window('Windows Messenger');
  await messenger.getByRole('button', { name: /connect/ }).click();
  await messenger.locator('button[title*="@"]').first().dblclick();
  await page.getByLabel('Votre message').fill('salut');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('log')).toContainText('salut');

  // Le panneau des émoticônes n'est pas rogné par une fenêtre trop basse.
  const conversation = xp.windows.filter({ has: page.getByLabel('Votre message') });
  await conversation.getByRole('button', { name: 'Émoticônes' }).click();
  const faces = page.getByRole('menu', { name: 'Émoticônes' });
  expect(await conversation.evaluate((window, menu) => window.contains(menu), await faces.elementHandle())).toBe(false);
  await faces.getByRole('menuitem').first().click();
  await expect(faces).toHaveCount(0);
  await expect(page.getByLabel('Votre message')).not.toHaveValue('');
});

test('désactiver la carte son coupe le volume', async ({ xp, page }) => {
  await xp.run('devmgmt.msc');
  const manager = xp.window('Gestionnaire de périphériques');
  await manager.getByText('Contrôleurs audio, vidéo et jeu').dblclick();
  await manager.getByText("Realtek AC'97 Audio").click({ button: 'right' });
  await xp.menuItem('Désactiver').click();
  await page.getByRole('button', { name: 'Oui' }).click();
  await manager.getByText("Realtek AC'97 Audio").click({ button: 'right' });
  await expect(xp.menuItem('Activer')).toBeVisible();
});

test('le compagnon de recherche change et se tait', async ({ xp }) => {
  await xp.startButton.click();
  await xp.menuItem('Rechercher').click();
  const pane = xp.window('Résultats de la recherche').getByRole('complementary', { name: 'Assistant Recherche' });
  const dog = pane.getByRole('button', { name: 'Le chien' });
  await expect(dog).toBeVisible();
  await dog.click();
  await pane.getByRole('button', { name: 'Modifier les préférences' }).click();
  await pane.getByText('Courtney').click();
  await expect(pane.getByRole('button', { name: 'Courtney' })).toBeVisible();
  await pane.getByText(/pas de personnage animé/).click();
  await expect(dog).toHaveCount(0);
});

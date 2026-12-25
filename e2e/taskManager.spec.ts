import { expect, test } from './fixtures';

test('« Toujours visible » et le choix des colonnes ont un effet', async ({ xp }) => {
  await xp.openIcon('Gestionnaire');
  const taskManager = xp.window('Gestionnaire des tâches');
  await xp.menu(taskManager, 'Options', 'Toujours visible');
  await xp.run('notepad');
  const zIndex = (window: typeof taskManager) => window.evaluate((element: { style: { zIndex: string } }) => Number(element.style.zIndex));
  expect(await zIndex(taskManager)).toBeGreaterThan(await zIndex(xp.window('Bloc-notes')));

  await taskManager.getByRole('tab', { name: 'Processus' }).click();
  await expect(taskManager.getByText('Threads')).toHaveCount(0);
  await xp.menu(taskManager, 'Affichage', 'Sélectionner les colonnes...');
  await xp.dialog().getByText('Threads').click();
  await xp.dialog().getByRole('button', { name: 'OK' }).click();
  await expect(taskManager.getByText('Threads')).toBeVisible();
});

test("une touche quitte l'écran bleu et relance l'ordinateur", async ({ xp, page }) => {
  await xp.openIcon('Gestionnaire');
  const taskManager = xp.window('Gestionnaire des tâches');
  await taskManager.getByRole('tab', { name: 'Processus' }).click();
  await taskManager.getByText('csrss.exe').click();
  await taskManager.getByRole('button', { name: 'Terminer le processus' }).click();
  await expect(xp.taskbar).toHaveCount(0);
  await page.waitForTimeout(900);
  const screen = () => page.locator('canvas').first().evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL().length);
  const blue = await screen();
  await page.keyboard.press('Space');
  await expect.poll(screen).not.toBe(blue);
});

test('terminer explorer.exe emporte le Bureau et la barre des tâches, qu’une nouvelle tâche ramène', async ({ xp, page }) => {
  await xp.run('notepad');
  const notepad = xp.window('Bloc-notes');
  await xp.openIcon('Poste de travail');
  const folder = xp.window('Poste de travail');
  await expect(folder).toBeVisible();
  await xp.openIcon('Gestionnaire');
  const taskManager = xp.window('Gestionnaire des tâches');

  // Un dossier ouvert est à l'`explorer.exe` du Bureau : il n'y en a qu'un.
  await taskManager.getByText('Poste de travail').click({ button: 'right' });
  await xp.menuItem('Aller dans le processus').click();
  const shell = taskManager.getByText('explorer.exe', { exact: true });
  await expect(shell).toHaveCount(1);
  await taskManager.getByRole('button', { name: 'Terminer le processus' }).click();
  await xp.dialog().getByRole('button', { name: 'Oui' }).click();
  await expect(xp.taskbar).toHaveCount(0);
  await expect(page.locator('[data-icon-id]')).toHaveCount(0);
  await expect(folder).toHaveCount(0);
  await expect(shell).toHaveCount(0);

  // Réduite, une fenêtre n'a plus que sa barre de titre, en bas à gauche.
  await xp.minimize(notepad);
  const caption = page.getByRole('group', { name: 'Sans titre - Bloc-notes' });
  await expect(caption).toBeVisible();
  expect(await caption.boundingBox()).toMatchObject({ x: 0, width: 160 });
  await xp.close(taskManager);
  await caption.dblclick({ position: { x: 45, y: 15 } });
  await expect(notepad).toBeVisible();
  await expect(caption).toHaveCount(0);

  await page.keyboard.press('Control+Alt+End');
  await xp.menu(taskManager, 'Fichier', 'Nouvelle tâche (Exécuter...)');
  await xp.window('Exécuter').getByRole('textbox').fill('explorer');
  await page.keyboard.press('Enter');
  await expect(xp.taskbar).toBeVisible();
  await expect(xp.icon('Poste de travail')).toBeVisible();
  await expect(notepad).toBeVisible();
});

test('sans barre des tâches, la façade du PC fait Ctrl+Alt+Suppr et redémarre', async ({ xp, page }) => {
  await xp.run('cmd');
  await expect(xp.window('Invite de commandes')).toBeVisible();
  await page.keyboard.type('taskkill /im explorer.exe');
  await page.keyboard.press('Enter');
  const front = page.getByRole('button', { name: 'Façade du PC' });
  await front.click();
  await page.getByRole('button', { name: 'Ctrl+Alt+Suppr' }).click();
  await expect(xp.window('Gestionnaire des tâches')).toBeVisible();
  await front.click();
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
  const account = page.locator('[class*=accountTile]').first();
  for (let second = 0; second < 60 && !(await account.isVisible()); second += 1) await page.clock.runFor(1000);
  await xp.logon();
  await expect(xp.windows).toHaveCount(0);
});

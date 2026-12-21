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

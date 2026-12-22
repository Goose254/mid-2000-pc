import { expect, test } from './fixtures';

test('Tâches planifiées : l\'assistant crée une tâche, que l\'on exécute, renomme et supprime', async ({ xp, page }) => {
  await xp.run('mstask');
  const tasks = xp.window('Tâches planifiées');
  await tasks.getByRole('option', { name: 'Création d\'une tâche planifiée' }).dblclick();

  const wizard = xp.dialog('Assistant Tâche planifiée');
  const next = wizard.getByRole('button', { name: 'Suivant >' });
  await next.click();
  await expect(next).toBeDisabled();
  await wizard.getByText('Calculatrice', { exact: true }).click();
  await next.click();
  await wizard.getByText('Toutes les semaines').click();
  await next.click();
  // Aucun jour coché : Windows refuse.
  await next.click();
  await expect(page.getByText('Tâche hebdomadaire incorrecte')).toBeVisible();
  await page.getByRole('button', { name: 'OK', exact: true }).last().click();
  await wizard.getByText('vendredi').click();
  await next.click();
  await next.click();
  await wizard.getByRole('button', { name: 'Terminer' }).click();

  const task = tasks.getByRole('option', { name: /Calculatrice/ });
  await expect(task).toContainText('tous les ven. de chaque semaine');

  await task.click({ button: 'right' });
  await xp.menuItem('Exécuter').click();
  await expect(xp.window('Calculatrice')).toBeVisible();
  await expect(task).toContainText('En cours d\'exécution');
  await xp.close(xp.window('Calculatrice'));
  await expect(task).not.toContainText('En cours d\'exécution');

  await task.click();
  await page.keyboard.press('F2');
  await page.keyboard.type('Compter');
  await page.keyboard.press('Enter');
  const renamed = tasks.getByRole('option', { name: /Compter/ });
  await expect(renamed).toBeVisible();
  await page.keyboard.press('Delete');
  await page.getByRole('button', { name: 'Oui' }).click();
  await expect(renamed).toHaveCount(0);
});

test('Tâches planifiées : la feuille de propriétés désactive une tâche', async ({ xp, page }) => {
  await xp.run('mstask');
  const tasks = xp.window('Tâches planifiées');
  await xp.menu(tasks, 'Avancé', 'Suspendre le Planificateur de tâches');
  await tasks.locator('[data-menu-button]').filter({ hasText: 'Fichier' }).first().click();
  await xp.menuItem('Nouveau').hover();
  await xp.menuItem('Tâche planifiée').click();
  await page.keyboard.press('Enter');
  const task = tasks.getByRole('option', { name: /Nouvelle Tâche/ });
  await task.dblclick();
  const sheet = xp.dialog('Nouvelle Tâche');
  await sheet.getByText('Activée (').click();
  await sheet.getByRole('button', { name: 'OK' }).click();
  await expect(task).toContainText('Désactivé');
});

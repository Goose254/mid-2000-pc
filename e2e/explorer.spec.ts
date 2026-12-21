import { expect, test } from './fixtures';

test('F2 ne fait rien sur un lecteur, un dossier système ou la Corbeille', async ({ xp, page }) => {
  await xp.openIcon('Poste de travail');
  const explorer = xp.windows.first();
  const item = (name: string) => explorer.locator('[data-itemkey]').filter({ hasText: name });

  await item('Disque local (C:)').click();
  await page.keyboard.press('F2');
  await expect(explorer.locator('[data-itemkey] input')).toHaveCount(0);

  await item('Disque local (C:)').dblclick();
  await item('WINDOWS').click();
  await page.keyboard.press('F2');
  await expect(explorer.locator('[data-itemkey] input')).toHaveCount(0);

  await item('Lisez-moi.txt').click();
  await page.keyboard.press('F2');
  await expect(explorer.locator('[data-itemkey] input')).toHaveValue('Lisez-moi.txt');
  await page.keyboard.press('Escape');

  await item('Lisez-moi.txt').click();
  await page.keyboard.press('Delete');
  await page.getByRole('dialog').getByRole('button', { name: 'Oui' }).click();
  await xp.openIcon('Corbeille');
  const trash = xp.window('Corbeille');
  await trash.locator('[data-itemkey]').click();
  await page.keyboard.press('F2');
  await expect(trash.locator('[data-itemkey] input')).toHaveCount(0);
  await expect(xp.taskbar).toBeVisible();
});

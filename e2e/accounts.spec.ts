import { expect, test } from './fixtures';

test('un compte protégé demande son mot de passe à l’ouverture de session', async ({ xp, page }) => {
  await xp.run('nusrmgr.cpl');
  const accounts = xp.window('Comptes d\'utilisateurs');
  await accounts.getByRole('button', { name: /^Utilisateur/ }).click();
  await accounts.getByRole('button', { name: 'Créer un mot de passe' }).click();
  await page.keyboard.type('bliss');
  await accounts.getByLabel('Confirmez').fill('autre');
  await page.keyboard.press('Enter');
  await expect(accounts.getByRole('alert')).toContainText('ne correspondent pas');
  await accounts.getByLabel('Confirmez').fill('bliss');
  await accounts.getByLabel('indication').fill('une colline');
  await page.keyboard.press('Enter');
  await expect(accounts.getByRole('button', { name: 'Modifier le mot de passe' })).toBeVisible();

  await xp.logOff();
  const account = page.locator('[data-logon-account]').first();
  await account.click({ timeout: 15_000 });
  await page.keyboard.type('faux');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toContainText('oublié');
  await page.getByRole('button', { name: 'indication' }).click();
  await expect(page.getByRole('alert')).toContainText('une colline');
  await page.getByLabel('Entrez votre mot de passe').fill('bliss');
  await page.keyboard.press('Enter');
  await expect(xp.taskbar).toBeVisible({ timeout: 15_000 });
});

test('créer, renommer et supprimer un compte', async ({ xp, page }) => {
  await xp.run('nusrmgr.cpl');
  const accounts = xp.window('Comptes d\'utilisateurs');
  const button = (name: string | RegExp) => accounts.getByRole('main').getByRole('button', { name });

  await button('Créer un nouveau compte').click();
  await page.keyboard.type('utilisateur');
  await page.keyboard.press('Enter');
  await expect(accounts.getByRole('alert')).toContainText('existe déjà');
  await page.keyboard.press('Control+a');
  await page.keyboard.type('Lucas');
  await page.keyboard.press('Enter');
  await accounts.getByText('Compte limité').click();
  await button('Créer le compte').click();
  await expect(button('Lucas')).toContainText('Compte limité');

  await button('Modifier un compte').click();
  await button('Lucas').click();
  await button('Supprimer le compte').click();
  await button('Supprimer le compte').click();
  await expect(button('Lucas')).toHaveCount(0);

  // Le compte ouvert, seul administrateur, ne peut être ni supprimé, ni limité.
  await button(/^Utilisateur/).click();
  await expect(button('Supprimer le compte')).toBeDisabled();
  await button('Modifier le type').click();
  await expect(accounts.getByRole('radio', { name: 'Compte limité' })).toBeDisabled();
});

test('le trait vertical et le compte ne bougent pas quand « Bienvenue » remplace le logo', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
  const account = page.locator('[class*=accountTile]').first();
  for (let second = 0; second < 60 && !(await account.isVisible()); second += 1) await page.clock.runFor(1000);

  const places = async () => ({
    divider: await page.locator('[class*=divider]').boundingBox(),
    picture: await page.locator('[class*=framed]').first().boundingBox(),
  });
  const before = await places();
  expect(before.divider?.width).toBe(1);
  await account.click();
  await expect(page.getByText('Bienvenue', { exact: true })).toBeVisible();
  expect(await places()).toEqual(before);
});

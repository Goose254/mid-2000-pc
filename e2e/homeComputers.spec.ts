import { expect, test } from './fixtures';

// Deux ordinateurs à la fois : le double de temps, sur la CI surtout.
test.slow();

test('« Ordinateurs de la maison » ouvre SALON dans un onglet, puis y ramène', async ({ xp, page }) => {
  await xp.openIcon('Ordinateurs de la maison');
  const home = xp.window('Ordinateurs de la maison');
  await expect(home.getByRole('radio', { name: 'Celui de Mamie Josette' })).toBeChecked();
  await home.getByRole('radio', { name: "L'ordinateur du salon" }).click();
  await expect(home).toContainText('Allumé, personne devant');

  const [salon] = await Promise.all([page.waitForEvent('popup'), home.getByRole('button', { name: 'Ouvrir dans un nouvel onglet' }).click()]);
  await expect(salon).toHaveURL(/\?pc=salon$/);
  await expect(salon.locator('[class*=accountTile]').first()).toBeVisible({ timeout: 15_000 });
  await expect(home.getByRole('radio', { name: "L'ordinateur du salon" })).toContainText('Ouvert dans un autre onglet');
  await home.getByRole('button', { name: 'Aller à son onglet' }).click();
  await expect(xp.dialog('Ordinateurs de la maison')).toHaveCount(0);
  expect(page.context().pages()).toHaveLength(2);

  // Ouvert à la main, son onglet ne se laisse pas montrer : on le dit.
  await salon.close();
  await expect(home.getByRole('button', { name: 'Ouvrir dans un nouvel onglet' })).toBeVisible();
  const other = await page.context().newPage();
  await other.goto('/?pc=salon');
  await home.getByRole('button', { name: 'Aller à son onglet' }).click();
  await expect(xp.dialog('Ordinateurs de la maison')).toContainText('SALON est déjà ouvert dans un autre onglet');
});

test('la lettre de Mamie Josette mène à son ordinateur, que l’on rend sans éteindre le sien', async ({ xp, page }) => {
  await xp.run('msimn');
  const mail = xp.window('Outlook Express');
  await mail.getByRole('button', { name: /non lus? dans votre Boîte de réception/ }).click();
  await mail.getByText('MON ORDINATEUR').first().click();
  const [hers] = await Promise.all([page.waitForEvent('popup'), mail.getByRole('button', { name: "S'occuper du PC de Mamie Josette" }).click()]);
  await expect(hers).toHaveURL(/\?pc=josette$/, { timeout: 15_000 });
  await expect(hers.getByRole('img', { name: 'BIOS' })).toBeVisible();
  await expect(mail.getByRole('button', { name: 'Retourner au PC de Mamie Josette' })).toBeVisible();

  // Le sien éteint, on la lui rend : l'onglet se ferme, et votre ordinateur n'a pas bougé.
  await hers.getByRole('button', { name: 'Façade du PC' }).click();
  await hers.getByRole('button', { name: 'Arrêt' }).click();
  await hers.getByRole('complementary', { name: 'Votre ordinateur' }).getByRole('button').click();
  await expect(hers.getByRole('button', { name: 'Fermer cet onglet et revenir au vôtre' })).toBeVisible();
  await Promise.all([hers.waitForEvent('close'), hers.getByRole('button', { name: "Rendre l'ordinateur à Mamie Josette" }).click()]);
  await page.clock.fastForward(180_000);
  await mail.getByRole('button', { name: /Envoyer\/Recevoir/ }).first().click();
  await expect(mail.getByText('TON GRAND-PÈRE TE LE RAPPORTE').first()).toBeVisible({ timeout: 15_000 });
});

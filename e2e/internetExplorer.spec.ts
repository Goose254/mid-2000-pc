import { expect, test } from './fixtures';

const TITLE = 'Microsoft Internet Explorer';

test('naviguer, revenir, chercher et tomber sur un site introuvable', async ({ xp, page }) => {
  await xp.run('iexplore');
  const browser = xp.window(TITLE);
  await expect(browser.getByText('À la une')).toBeVisible();

  await browser.getByRole('link', { name: 'Forum' }).click();
  await browser.getByRole('link', { name: /écran bleu/ }).click();
  await expect(browser.getByText('ça avait l\'air inutile', { exact: false })).toBeVisible();
  await page.keyboard.press('Backspace');
  await expect(browser.getByText('Qui est en ligne')).toBeVisible();
  await browser.getByRole('button', { name: 'Suivante', exact: true }).click();
  await expect(browser.getByRole('link', { name: '« Index du forum' })).toBeVisible();

  const address = browser.getByRole('textbox', { name: 'Adresse' });
  await address.fill('solitaire');
  await address.press('Enter');
  await browser.getByRole('link', { name: /^Astuces XP - Ce que/ }).click();
  await expect(browser.getByRole('heading', { name: 'Astuces XP' })).toBeVisible();

  await address.fill('www.example.com');
  await address.press('Enter');
  await xp.dialog('Alerte de sécurité').getByRole('button', { name: 'Non' }).click();
  await expect(browser.getByRole('heading', { name: 'Impossible d\'afficher la page' })).toBeVisible();

  await address.fill('C:\\WINDOWS');
  await address.press('Enter');
  await expect(xp.window('WINDOWS').first()).toBeVisible();
});

test('signer le livre d\'or et ajouter la page aux Favoris', async ({ xp, page }) => {
  await xp.run('http://membres.toile2000.pc/kevin/');
  const browser = xp.window(TITLE);
  await browser.getByRole('textbox', { name: 'Pseudo' }).fill('Zoé');
  await browser.getByRole('textbox', { name: 'Message' }).fill('Trop bien <b>ton</b> site');
  await browser.getByRole('button', { name: 'Signer !!!' }).click();
  await expect(browser.getByText('Trop bien <b>ton</b> site')).toBeVisible();

  await page.keyboard.press('Control+d');
  const dialog = xp.dialog('Ajout de Favoris');
  await dialog.getByRole('textbox').fill('Le site de Kévin');
  await dialog.getByRole('button', { name: 'OK' }).click();
  await browser.getByRole('button', { name: 'Favoris', exact: true }).last().click();
  await browser.getByRole('complementary').getByRole('button', { name: 'Toile 2000' }).click();
  await expect(browser.getByText('À la une')).toBeVisible();
  await browser.getByRole('complementary').getByRole('button', { name: 'Le site de Kévin' }).click();
  await expect(browser.getByText('Trop bien <b>ton</b> site')).toBeVisible();
});

test('télécharger un programme et le lancer', async ({ xp }) => {
  await xp.run('www.telecharge.pc');
  await xp.window(TITLE).getByRole('link', { name: 'salut.bat' }).click();
  await xp.dialog('Téléchargement de fichier').getByRole('button', { name: 'Enregistrer' }).click();
  await xp.dialog('Enregistrer sous').getByRole('button', { name: 'Enregistrer' }).click();
  const done = xp.dialog('Téléchargement terminé');
  await done.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await expect(xp.window('Salut')).toContainText('Salut Utilisateur !');
});

test('visiter le portfolio depuis l\'annuaire, jusqu\'au livre d\'or', async ({ xp }) => {
  await xp.run('iexplore');
  const browser = xp.window(TITLE);
  await browser.getByRole('link', { name: 'Vincent Douay' }).click();
  await expect(browser.getByRole('heading', { name: /Je reprends des produits critiques/ })).toBeVisible();

  // Aucune image cassée, et rien qui dépasse de la fenêtre par défaut.
  const view = await browser.locator('[data-page]').evaluate((host) => {
    const view = host.parentElement!;
    const images = [...host.shadowRoot!.querySelectorAll('img')];
    return { broken: images.filter((image) => image.complete && image.naturalWidth === 0).length, images: images.length, overflow: view.scrollWidth - view.clientWidth };
  });
  expect(view).toEqual({ broken: 0, images: 6, overflow: 0 });

  const menu = browser.getByRole('list').first();
  for (const [entry, title] of [
    ['Parcours', 'Parcours'],
    ['Réalisations', 'Réalisations'],
    ['Méthode', 'Comment je travaille'],
    ['Liens', 'Liens'],
  ]) {
    await menu.getByRole('link', { name: entry, exact: true }).click();
    await expect(browser.getByRole('heading', { name: title, exact: true, level: 1 })).toBeVisible();
  }

  // Une vraie adresse : la page d'erreur propose de l'ouvrir au-dehors.
  await browser.getByRole('link', { name: 'github.com/Goose254' }).click();
  await expect(browser.getByRole('button', { name: 'ouvrez-le dans votre vrai navigateur' })).toBeVisible();
  await browser.getByRole('button', { name: 'Précédente', exact: true }).first().click();

  await menu.getByRole('link', { name: 'Contact' }).click();
  await browser.getByRole('textbox', { name: 'Votre nom' }).fill('Ana');
  await browser.getByRole('textbox', { name: 'Votre message' }).fill('Sortie trouvée');
  await browser.getByRole('button', { name: "Signer le livre d'or" }).click();
  await expect(browser.getByText('Sortie trouvée')).toBeVisible();
});

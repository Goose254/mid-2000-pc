import { expect, type XpDesktop } from './fixtures';

/** De la page du partagiciel jusqu'au programme lancé. */
export const download = async (xp: XpDesktop, page: string, name: string) => {
  await xp.run(`www.essayez-moi.pc/${page}`);
  await xp.page.getByRole('link', { name: `Télécharger ${name}` }).click();
  await xp.dialog('Téléchargement de fichier').getByRole('button', { name: 'Ouvrir' }).click();
  await xp.dialog('Fichier ouvert - Avertissement de sécurité').getByRole('button', { name: 'Exécuter' }).click({ timeout: 20_000 });
};

/** Même chose, en passant par son installation. */
export const install = async (xp: XpDesktop, page: string, name: string) => {
  await download(xp, page, name);
  const setup = xp.window(`Installation de ${name}`);
  const next = setup.getByRole('button', { name: 'Suivant >' });
  await next.click();
  await expect(next).toBeDisabled();
  await setup.getByText("Je comprends et j'accepte").click();
  await next.click();
  await expect(setup.getByRole('textbox')).toHaveValue(`C:\\Program Files\\${name}`);
  await next.click();
  await next.click();
  // Avant la fin : le programme lancé peut recouvrir tout l'écran.
  await xp.close(xp.window('Internet Explorer'));
  await setup.getByRole('button', { name: 'Terminer' }).click({ timeout: 20_000 });
  await expect(setup).toHaveCount(0);
};

export const removeFromControlPanel = async (xp: XpDesktop, name: string) => {
  await xp.run('appwiz.cpl');
  const list = xp.window('Ajouter ou supprimer des programmes');
  await list.getByText(name).first().click();
  await list.getByRole('button', { name: 'Modifier/Supprimer' }).click();
  return xp.window(`Désinstallation de ${name}`);
};

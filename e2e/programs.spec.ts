import type { Page } from '@playwright/test';
import { expect, readDisk, test, XpDesktop } from './fixtures';

/** De la page du partagiciel jusqu'au programme lancé. */
const download = async (xp: XpDesktop, page: string, name: string) => {
  await xp.run(`www.essayez-moi.pc/${page}`);
  await xp.page.getByRole('link', { name: `Télécharger ${name}` }).click();
  await xp.dialog('Téléchargement de fichier').getByRole('button', { name: 'Ouvrir' }).click();
};

const install = async (xp: XpDesktop, page: string, name: string) => {
  await download(xp, page, name);
  await xp.dialog('Fichier ouvert - Avertissement de sécurité').getByRole('button', { name: 'Exécuter' }).click({ timeout: 20_000 });
  const setup = xp.window(`Installation de ${name}`);
  const next = setup.getByRole('button', { name: 'Suivant >' });
  await next.click();
  await expect(next).toBeDisabled();
  await setup.getByText("Je comprends et j'accepte").click();
  await next.click();
  await expect(setup.getByRole('textbox')).toHaveValue(`C:\\Program Files\\${name}`);
  await next.click();
  await next.click();
  await setup.getByRole('button', { name: 'Terminer' }).click({ timeout: 20_000 });
  await expect(setup).toHaveCount(0);
  await xp.close(xp.window('Internet Explorer'));
};

/** Entrées du menu Démarrer > Tous les programmes. */
const openAllPrograms = async (xp: XpDesktop) => {
  await xp.startButton.click();
  await xp.page.getByText('Tous les programmes').click();
};

const removeFromControlPanel = async (xp: XpDesktop, name: string) => {
  await xp.run('appwiz.cpl');
  const list = xp.window('Ajouter ou supprimer des programmes');
  await list.getByText(name).first().click();
  await list.getByRole('button', { name: 'Modifier/Supprimer' }).click();
  return xp.window(`Désinstallation de ${name}`);
};

/** Un point du champ de Rondépi, en pixels depuis son coin. */
const dragInField = async (page: Page, field: { x: number; y: number }, from: [number, number], to: [number, number]) => {
  await page.mouse.move(field.x + from[0], field.y + from[1]);
  await page.mouse.down();
  await page.mouse.move(field.x + to[0], field.y + to[1], { steps: 5 });
  await page.mouse.up();
};

test.describe('programmes WebAssembly', () => {
  test.slow();

  test('se télécharge, s’installe, bloque, se tue et se désinstalle', async ({ xp, page }) => {
    await install(xp, 'souffrepc', 'SouffrePC');
    const program = xp.window('SouffrePC');
    await expect(program.getByRole('button', { name: 'Tourner en rond' })).toBeVisible();
    await expect(xp.icon('SouffrePC')).toBeVisible();
    await openAllPrograms(xp);
    await expect(xp.menuItem('SouffrePC')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');

    // Une vraie boucle sans fin : Windows, lui, continue.
    await program.getByRole('button', { name: 'Tourner en rond' }).click();
    await expect(xp.window('SouffrePC (Ne répond pas)')).toBeVisible({ timeout: 20_000 });
    await xp.run('taskmgr');
    const tasks = xp.window('Gestionnaire des tâches de Windows');
    await expect(tasks.getByText('Ne répond pas', { exact: true })).toBeVisible();
    await tasks.getByText('SouffrePC', { exact: true }).click();
    await tasks.getByRole('button', { name: 'Fin de tâche' }).click();
    await page.getByRole('button', { name: 'Terminer maintenant' }).click();
    await expect(program).toHaveCount(0);
    await xp.close(tasks);

    const remover = await removeFromControlPanel(xp, 'SouffrePC');
    await remover.getByRole('button', { name: 'Oui' }).click();
    await expect(remover.getByText('a été retiré de votre ordinateur')).toBeVisible();
    await remover.getByRole('button', { name: 'OK' }).click();
    await expect(xp.icon('SouffrePC')).toHaveCount(0);
    await expect.poll(() => readDisk(page)).not.toContain('souffrepc.exe');
  });

  test('un plantage ferme le programme et s’inscrit au journal', async ({ xp }) => {
    await install(xp, 'souffrepc', 'SouffrePC');
    const program = xp.window('SouffrePC');
    await program.getByRole('button', { name: 'Diviser par zéro' }).click();
    const error = xp.dialog("souffrepc.exe - Erreur d'application");
    await expect(error).toContainText('0xc0000094');
    await error.getByRole('button', { name: 'OK' }).click();
    await expect(program).toHaveCount(0);

    await xp.run('eventvwr');
    const events = xp.window("Observateur d'événements");
    await events.getByText('Application', { exact: true }).first().click();
    await expect(events.getByText('Application Error')).toBeVisible();

    // Il se relance comme si de rien n'était.
    await xp.close(events);
    await xp.openIcon('SouffrePC');
    await expect(program).toBeVisible();
  });

  test('un programme figé retient la fermeture de session, puis la laisse finir', async ({ xp, page }) => {
    await install(xp, 'souffrepc', 'SouffrePC');
    await xp.window('SouffrePC').getByRole('button', { name: 'Tourner en rond' }).click();
    await expect(xp.window('SouffrePC (Ne répond pas)')).toBeVisible({ timeout: 20_000 });
    await xp.logOff();
    await page.getByRole('button', { name: 'Terminer maintenant' }).click();
    await expect(page.locator('[class*=accountTile]').first()).toBeVisible({ timeout: 20_000 });
    expect(page.workers()).toHaveLength(0);
  });

  test('un champ dessiné s’enregistre, puis s’ouvre d’un double-clic', async ({ xp, page }) => {
    await install(xp, 'rondepi', 'Rondépi');
    const program = xp.window('Rondépi');
    const field = (await program.locator('canvas').boundingBox())!;
    await dragInField(page, field, [220, 220], [330, 220]);
    await expect(program.getByText('Rond de 80 m')).toBeVisible();
    await expect(xp.window('Sans titre * - Rondépi')).toBeVisible();

    // Fermer un champ modifié pose la question.
    await xp.close(program);
    await xp.dialog('Rondépi').getByRole('button', { name: 'Annuler' }).click();
    await page.keyboard.press('Control+s');
    const save = xp.dialog('Enregistrer sous');
    await save.getByRole('textbox').fill('C:\\Documents and Settings\\Utilisateur\\Bureau\\essai.rde');
    await save.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(xp.window('essai.rde - Rondépi')).toBeVisible();
    await xp.close(program);
    await expect(program).toHaveCount(0);

    await xp.openIcon('essai');
    await expect(xp.window('essai.rde - Rondépi').getByText('Rond de 80 m')).toBeVisible();
  });

  test('un programme abîmé n’est plus une application valide', async ({ xp }) => {
    await install(xp, 'souffrepc', 'SouffrePC');
    await xp.close(xp.window('SouffrePC'));
    await xp.run('cmd');
    await expect(xp.window('Invite de commandes').getByRole('log')).toContainText('Microsoft Windows XP');
    await xp.page.keyboard.type('echo abc > "C:\\Program Files\\SouffrePC\\souffrepc.exe"\n');
    await xp.openIcon('SouffrePC');
    await expect(xp.dialog()).toContainText("n'est pas une application Win32 valide");
  });
});

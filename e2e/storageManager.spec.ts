import { readFile, writeFile } from 'node:fs/promises';
import type { Locator, Page } from '@playwright/test';
import { expect, readDisk, test, XpDesktop } from './fixtures';

const TITLE = 'Gestion du stockage local';
const NOTEPAD = 'mid-2000-pc-notepad-v1';

const open = async (xp: XpDesktop): Promise<Locator> => {
  await xp.run('stormgmt.msc');
  const manager = xp.window(TITLE);
  await expect(manager.getByText('Espace utilisé')).toBeVisible();
  return manager;
};
const node = (manager: Locator, name: string) => manager.getByRole('tree').getByText(name, { exact: true }).first();
const row = (manager: Locator, key: string) => manager.getByRole('row').filter({ hasText: key });
const stored = (page: Page, key: string) => page.evaluate((name) => localStorage.getItem(name), key);

/** Réglage tenu par un programme : le retour à la ligne du Bloc-notes. */
const wrapLines = async (xp: XpDesktop) => {
  await xp.run('notepad');
  const notepad = xp.window('Bloc-notes');
  await xp.menu(notepad, 'Format', 'Retour automatique à la ligne');
  await expect.poll(() => stored(xp.page, NOTEPAD)).toContain('"wrap":true');
  await xp.close(notepad);
};

/** Le simulateur vient de recharger la page : on rouvre la session. */
const restart = async (xp: XpDesktop) => {
  const { page } = xp;
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
  const account = page.locator('[class*=accountTile]').first();
  for (let second = 0; second < 60 && !(await account.isVisible()); second += 1) await page.clock.runFor(1000);
  await xp.logon();
};

test('compte les fichiers du disque, et oublie pour de bon un réglage supprimé', async ({ xp, page }) => {
  await wrapLines(xp);
  // Le Planificateur de tâches commence son journal peu après l'ouverture de session : un fichier de plus.
  await expect.poll(() => readDisk(page)).toContain('SchedLgU.Txt');
  const manager = await open(xp);
  await node(manager, 'Disque virtuel').dblclick();
  await node(manager, 'Arborescence').click();
  const entries = row(manager, 'Arborescence du disque virtuel').locator('td[data-column=entries]');
  const count = async () => Number((await entries.innerText()).replace(/\D/g, ''));
  const before = await count();
  expect(before).toBeGreaterThan(20);

  await xp.run('cmd');
  await expect(xp.window('Invite de commandes')).toBeVisible();
  await page.keyboard.type('echo bonjour> C:\\Compte.txt');
  await page.keyboard.press('Enter');
  await xp.taskbarButton(TITLE).click();
  await expect
    .poll(async () => {
      await page.keyboard.press('F5');
      return count();
    })
    .toBe(before + 1);

  await node(manager, 'Programmes').click();
  await row(manager, NOTEPAD).click();
  await expect(manager.locator('pre')).toContainText('"wrap": true');
  await page.keyboard.press('Delete');
  const question = xp.dialog('Confirmer la suppression');
  await expect(question).toContainText('« Bloc-notes »');
  await expect(question).toContainText("valeur d'origine");
  await question.getByRole('button', { name: 'Non' }).click();
  expect(await stored(page, NOTEPAD)).not.toBeNull();
  await page.keyboard.press('Delete');
  await question.getByRole('button', { name: 'Oui' }).click();

  await restart(xp);
  expect(await stored(page, NOTEPAD)).toBeNull();
});

test('un export se réimporte, un fichier retouché est refusé', async ({ xp, page }, info) => {
  await wrapLines(xp);
  let manager = await open(xp);
  const saving = page.waitForEvent('download');
  await xp.menu(manager, 'Fichier', 'Tout exporter...');
  const file = info.outputPath('export.json');
  await (await saving).saveAs(file);

  const forged = info.outputPath('retouche.json');
  await writeFile(forged, (await readFile(file, 'utf8')).replace('\\"wrap\\":true', '\\"wrap\\":null'));
  await manager.locator('input[type=file]').setInputFiles(forged);
  await expect(xp.dialog(TITLE)).toContainText('abîmé ou modifié');
  await page.keyboard.press('Enter');

  await xp.menu(manager, 'Action', 'Tout effacer...');
  await xp.dialog('Tout effacer').getByRole('button', { name: 'Oui' }).click();
  await restart(xp);
  expect(await stored(page, NOTEPAD)).toBeNull();

  manager = await open(xp);
  await manager.locator('input[type=file]').setInputFiles(file);
  await expect(xp.dialog('Importer')).toContainText('Bloc-notes (PC-2005)');
  await xp.dialog('Importer').getByRole('button', { name: 'Oui' }).click();
  await restart(xp);
  expect(await stored(page, NOTEPAD)).toContain('"wrap":true');
});

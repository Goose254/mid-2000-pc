import { expect, test } from './fixtures';

test("l'invite de commandes manipule le même disque que l'Explorateur", async ({ xp, page }) => {
  await xp.run('cmd');
  const prompt = xp.window('Invite de commandes');
  const log = prompt.getByRole('log');
  const type = async (line: string) => {
    await page.keyboard.type(line);
    await page.keyboard.press('Enter');
  };
  await expect(log).toContainText('Microsoft Windows XP');
  await type('cd "\\Mes documents"');
  await type('echo depuis la console> console.txt');
  await type('dir');
  await expect(log).toContainText('console.txt');

  await page.keyboard.type('type cons');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(log).toContainText('depuis la console');

  await type('notepad console.txt');
  const notepad = xp.window('console.txt - Bloc-notes');
  await expect(notepad.getByRole('textbox')).toHaveValue(/depuis la console/);
  await xp.close(notepad);
  await expect(notepad).toHaveCount(0);

  await prompt.getByRole('log').click();
  await type('exit');
  await expect(prompt).toHaveCount(0);
});

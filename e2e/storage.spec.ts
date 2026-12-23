import { expect, readDisk, test, XpDesktop } from './fixtures';

const type = async (xp: XpDesktop, command: string) => {
  await xp.run('cmd');
  await expect(xp.window('Invite de commandes')).toBeVisible();
  await xp.page.keyboard.type(command);
  await xp.page.keyboard.press('Enter');
};

test('le disque se retrouve au rechargement', async ({ xp, page }) => {
  await type(xp, 'echo bonjour> C:\\Garde.txt');
  await expect.poll(() => readDisk(page)).toContain('"Garde.txt"');
  await page.reload();
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
  expect(await readDisk(page)).toContain('"Garde.txt"');
});

test('un disque enregistré par une ancienne version est repris, puis effacé de son ancienne place', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('fait')) return;
    sessionStorage.setItem('fait', '1');
    const now = Date.now();
    const file = { id: 'a', name: 'Ancien.txt', type: 'file', content: 'toujours là', size: 12, createdAt: now, modifiedAt: now };
    const root = { id: 'c', name: 'C:', type: 'folder', createdAt: now, modifiedAt: now, children: [file] };
    localStorage.setItem('mid-2000-pc-fs-v1', JSON.stringify({ root, trash: [] }));
  });
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
  await expect.poll(() => readDisk(page)).toContain('toujours là');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mid-2000-pc-fs-v1'))).toBeNull();
});

test('un stockage plein est annoncé, et le disque se réenregistre dès qu’il y a de la place', async ({ xp, page }) => {
  // Ce que fait un navigateur à court de place : il annule la transaction.
  await page.evaluate(() => {
    const { put } = IDBObjectStore.prototype;
    IDBObjectStore.prototype.put = function (...args) {
      if (!sessionStorage.getItem('plein')) return put.apply(this, args);
      this.transaction.abort();
      return null as never;
    };
    sessionStorage.setItem('plein', '1');
  });
  await type(xp, 'echo perdu> C:\\Plein.txt');
  await expect(page.getByText('Espace disque faible')).toBeVisible();
  expect(await readDisk(page)).not.toContain('"Plein.txt"');

  await page.evaluate(() => sessionStorage.removeItem('plein'));
  await page.keyboard.type('echo suite> C:\\Suite.txt');
  await page.keyboard.press('Enter');
  await expect.poll(() => readDisk(page)).toContain('"Plein.txt"');
});

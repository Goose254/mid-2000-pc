import { expect, test, type Page } from '@playwright/test';

const cmos = (page: Page) =>
  page.evaluate(() => {
    const { localStorage } = globalThis as unknown as { localStorage: { getItem(key: string): string | null } };
    return JSON.parse(localStorage.getItem('mid-2000-pc-cmos-v1') ?? 'null') as
      { values: Record<string, number>; supervisorPassword: string } | null;
  });

const setup = (page: Page) => page.getByRole('application', { name: 'CMOS Setup Utility' });

const press = async (page: Page, ...keys: string[]) => {
  for (const key of keys) await page.keyboard.press(key);
};

test('Entrée passe les écrans de démarrage jusqu’à l’écran d’accueil', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('img', { name: 'BIOS' })).toHaveCount(0);
  await expect(async () => {
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-logon-account]')).toBeVisible({ timeout: 300 });
  }).toPass({ timeout: 5000 });
});

test('le Setup garde les réglages et le mot de passe, qu’il redemande', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
  await press(page, 'Delete', 'Enter');
  await expect(setup(page)).toBeVisible();

  // Advanced BIOS Features › First Boot Device, dans la liste ouverte par Entrée.
  await press(page, 'ArrowDown', 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown');
  await press(page, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter', 'Escape');
  // Set Supervisor Password.
  await press(page, 'ArrowRight', 'ArrowDown', 'ArrowDown', 'Enter');
  await page.keyboard.type('abc');
  await press(page, 'Enter');
  await page.keyboard.type('abc');
  await press(page, 'Enter', 'F10');
  expect(await cmos(page)).toBeNull();
  await press(page, 'Enter');
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
  const saved = await cmos(page);
  expect(saved?.values['advbios::boot1']).toBe(2);
  expect(saved?.supervisorPassword).toBe('abc');

  await press(page, 'Delete', 'Enter');
  await page.keyboard.type('faux');
  await press(page, 'Enter');
  await expect(setup(page)).toHaveCount(0);
  await page.keyboard.type('abc');
  await press(page, 'Enter');
  await expect(setup(page)).toBeVisible();
});

test('le Setup s’utilise à la souris', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Setup/ }).click();
  await page.getByRole('img', { name: 'BIOS' }).click();
  const box = (await setup(page).boundingBox())!;
  const click = (x: number, y: number) => page.mouse.click(box.x + (x / 640) * box.width, box.y + (y / 400) * box.height);
  await click(80, 65); // Standard CMOS Features
  await click(500, 357); // ESC:Exit
  await click(40, 315); // F10 : Save & Exit Setup
  await click(250, 200); // Yes
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
  expect(await cmos(page)).not.toBeNull();
});

test('le bouton « Arrêt » de la façade coupe le courant : Windows n’en dit rien', async ({ page }) => {
  await page.goto('/');
  const bios = page.getByRole('img', { name: 'BIOS' });
  await expect(bios).toBeVisible();
  await page.getByRole('button', { name: 'Façade du PC' }).click();
  await page.getByRole('button', { name: 'Arrêt', exact: true }).click();
  await expect(bios).toHaveCount(0);
  await expect(page.getByText('en toute sécurité')).toHaveCount(0);
  await page.getByRole('button', { name: "Rallumer l'ordinateur" }).click();
  await expect(bios).toBeVisible();
});

test('l’invite de commandes en mode sans échec s’ouvre sans Bureau, et « explorer » le fait venir', async ({ page }) => {
  test.slow();
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
  await press(page, 'F8', 'Enter');
  await expect(page.getByText('Invite de commandes en mode sans échec')).toBeVisible();
  await press(page, 'ArrowDown', 'ArrowDown', 'Enter');
  const account = page.locator('[data-logon-account]');
  await expect(async () => {
    await page.keyboard.press('Enter');
    await expect(account).toBeVisible({ timeout: 300 });
  }).toPass({ timeout: 20_000 });
  await account.click();
  const prompt = page.locator('div[data-window-id]').filter({ hasText: 'Microsoft Windows XP' });
  await expect(prompt).toBeVisible({ timeout: 20_000 });
  const taskbar = page.locator('[data-taskbar]');
  await expect(taskbar).toHaveCount(0);
  await expect(page.locator('[data-icon-id]')).toHaveCount(0);
  await prompt.click();
  await page.keyboard.type('explorer');
  await page.keyboard.press('Enter');
  await expect(taskbar).toBeVisible();
});

import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const desk = (page: Page) => page.locator('[data-desk]');
const bios = (page: Page) => page.getByRole('img', { name: 'BIOS' });
const restart = (page: Page) => page.getByRole('button', { name: "Rallumer l'ordinateur" });

/** Coupe le courant par la façade, sans attendre Windows. */
const cutPower = async (page: Page) => {
  await page.goto('/');
  await expect(bios(page)).toBeVisible();
  await page.getByRole('button', { name: 'Façade du PC' }).click();
  await page.getByRole('button', { name: 'Arrêt', exact: true }).click();
};
const sitDown = async (page: Page) => {
  await cutPower(page);
  await expect(desk(page)).toHaveAttribute('data-phase', 'sitting', { timeout: 15_000 });
};

test('l’ordinateur éteint, on recule devant le bureau, et le bouton de la tour ramène au BIOS', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await sitDown(page);
  // Rien d'autre que la pièce : ni l'ancien écran, ni la petite façade.
  await expect(page.getByText('en toute sécurité')).toHaveCount(0);
  await expect(page.locator('[data-pc-front]')).toHaveCount(0);
  await restart(page).click();
  await expect(bios(page)).toBeVisible({ timeout: 10_000 });
  await expect(desk(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('un CD mis avec un trombone est dans le lecteur quand l’ordinateur se rallume', async ({ page }) => {
  await sitDown(page);
  await page.getByRole('button', { name: 'Lecteur de CD' }).click();
  const discs = page.getByRole('group', { name: 'Vos CD' });
  await expect(discs).toContainText('trombone');
  await discs.getByRole('button', { name: 'CD de Windows XP Professionnel' }).click();
  await expect(discs.getByRole('button', { name: 'Éjecter CD de Windows XP Professionnel' })).toBeVisible();
  // Le tiroir se referme tout seul, puis Échap éloigne de la tour.
  await expect(discs).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(desk(page)).not.toHaveAttribute('data-close');
  await restart(page).click();
  await page.getByRole('button', { name: 'Façade du PC' }).click({ timeout: 10_000 });
  await expect(page.getByRole('button', { name: 'Lecteur de CD' })).toContainText('CD de Windows XP Professionnel');
});

test('ce qui est dans un lecteur n’est plus sur le bureau', async ({ page }) => {
  await sitDown(page);
  const floppy = page.getByRole('button', { name: 'Disquette « Exposé »' });
  await floppy.click();
  await page.getByRole('group', { name: 'Vos disquettes' }).getByRole('button', { name: 'Disquette « Exposé »' }).click();
  await page.getByRole('button', { name: 'Reculer' }).click();
  await expect(restart(page)).toBeVisible();
  await expect(floppy).toHaveCount(0);
  await expect(page.locator('img[src*="noFloppy"]')).toHaveCSS('opacity', '1');
});

for (const [hour, light] of [['11:00', 'day'], ['16:10', 'blinds'], ['19:30', 'evening'], ['02:00', 'night']]) {
  test(`à ${hour} en décembre, la pièce a sa lumière`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(`2005-12-20T${hour}:00`));
    await cutPower(page);
    await expect(desk(page).locator('img').first()).toHaveAttribute('src', new RegExp(`${light}-room`));
  });
}

test('sans ses images, l’ancien écran et la façade reprennent leur place', async ({ page }) => {
  await page.route(/\/assets\/[a-z]+-room-[^/]+\.webp$/, (route) => route.abort());
  await cutPower(page);
  await expect(restart(page)).toBeVisible();
  await expect(desk(page)).toHaveCount(0);
  await expect(page.locator('[data-pc-front]')).toBeVisible();
  await restart(page).click();
  await expect(bios(page)).toBeVisible();
});

test.describe('sur un téléphone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('le bureau se cadre en hauteur, et la liste des disques tient dans l’écran', async ({ page }) => {
    await sitDown(page);
    await expect(desk(page).locator('img').first()).toHaveAttribute('src', /-tall/);
    await page.getByRole('button', { name: 'Lecteur de CD' }).tap();
    const box = (await page.getByRole('group', { name: 'Vos CD' }).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(box.y + box.height).toBeLessThanOrEqual(844);
  });
});

test.describe('sans animations', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('on passe d’un écran à l’autre sans mouvement ni film', async ({ page }) => {
    await sitDown(page);
    await expect(page.locator('video')).toHaveCount(0);
    await restart(page).click();
    await expect(bios(page)).toBeVisible();
  });
});

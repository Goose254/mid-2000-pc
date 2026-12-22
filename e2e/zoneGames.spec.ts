import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** Avance l'horloge pas à pas : chaque coup n'arme sa minuterie qu'une fois le précédent affiché. */
const runUntil = async (page: Page, isDone: () => Promise<boolean>): Promise<void> => {
  for (let step = 0; step < 200 && !(await isDone()); step += 1) await page.clock.runFor(1500);
  expect(await isDone()).toBe(true);
};

/** Passe la présentation et la recherche, jusqu'à voir `ready`. */
const sitDown = async (page: Page, ready: Locator): Promise<void> => {
  await page.getByRole('dialog').getByRole('button', { name: 'Jouer' }).click();
  await runUntil(page, () => ready.isVisible());
};

test('Atout Pique : annoncer, jouer une levée et lire le score', async ({ xp, page }) => {
  await xp.run('shvlzm');
  const game = xp.window('Atout Pique sur Internet').first();
  const show = game.getByRole('button', { name: 'Montrer les cartes' });
  await sitDown(page, show);
  await expect(game.locator('[data-card]')).toHaveCount(13);

  await show.click();
  await page.keyboard.type('3');
  await page.keyboard.press('Enter');
  const auto = game.getByRole('button', { name: 'Jeu automatique' });
  await runUntil(page, () => auto.isEnabled());
  await expect(game.locator('[data-bid="0"]')).toHaveText(/\/ 3$/);

  await auto.click();
  const result = page.getByRole('dialog', { name: 'Résultats de la levée' });
  await runUntil(page, () => result.isVisible());
  await page.keyboard.press('Escape');
  await expect(result).toBeHidden();

  // Fermer en pleine partie demande confirmation.
  await xp.titleBar(game).getByRole('button', { name: 'Fermer' }).click();
  await page.getByRole('button', { name: 'Oui' }).click();
  await expect(game).toBeHidden();
});

test('Backgammon : lancer les dés, déplacer un pion et parler', async ({ xp, page }) => {
  await xp.run('bckgzm');
  const game = xp.window('Backgammon sur Internet').first();
  const roll = game.getByRole('button', { name: 'Lancer' });
  await sitDown(page, roll);

  await game.getByRole('combobox').click();
  await page.getByRole('listbox').getByRole('option', { name: 'Bonjour', exact: true }).click();
  await expect(game.getByRole('log')).toContainText('> Bonjour');

  // L'adversaire peut commencer, ou les dés être égaux : on attend un pion à prendre.
  const targets = game.locator('[data-target]');
  const pick = async (): Promise<boolean> => {
    for (const point of [6, 8, 13, 24]) {
      await game.locator(`[data-place="${point}"]`).hover({ position: { x: 8, y: 90 } });
      if ((await targets.count()) > 0) return true;
    }
    return false;
  };
  await runUntil(page, async () => {
    if (await roll.isVisible()) await roll.click();
    return pick();
  });
  const pips = game.getByText(/^Points.*\d$/).first();
  const before = await pips.textContent();
  const target = await targets.first().getAttribute('data-target');
  await page.mouse.down();
  await page.mouse.up();
  await game.locator(`[data-place="${target}"]`).click({ position: { x: 8, y: 90 } });
  await expect(pips).not.toHaveText(before ?? '');
});

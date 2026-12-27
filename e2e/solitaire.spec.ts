import { expect, test } from './fixtures';

test('tirer, déplacer, annuler et changer les options du Solitaire', async ({ xp, page }) => {
  await xp.run('sol');
  const game = xp.window('Solitaire');
  const waste = game.locator('[data-pile="waste"]');
  const status = game.getByRole('status');

  await expect(game.locator('[data-pile="stock"]')).toHaveCount(24);
  await game.locator('[data-pile="stock"]').last().click();
  await expect(waste).toHaveCount(3);
  await expect(status).toContainText(/Temps : [1-9]/);

  // Une carte lâchée hors de toute pile revient à sa place.
  const card = waste.last();
  const before = (await card.boundingBox())!;
  await card.hover();
  await page.mouse.down();
  await page.mouse.move(before.x + 20, before.y + 220, { steps: 5 });
  expect((await card.boundingBox())!.y).toBeGreaterThan(before.y + 100);
  await page.mouse.up();
  await expect(waste.or(game.locator('[data-pile^="tableau"]')).first()).toBeVisible();

  await page.keyboard.press('F2');
  await expect(waste).toHaveCount(0);
  await game.locator('[data-pile="stock"]').last().click();
  await page.keyboard.press('Control+z');
  await expect(waste).toHaveCount(0);

  await xp.menu(game, 'Partie', 'Options...');
  const options = xp.dialog('Options');
  await options.getByText('Vegas').click();
  await options.getByText('Tirer une carte').click();
  await options.getByRole('button', { name: 'OK' }).click();
  await expect(status).toContainText(/-52/);
  await game.locator('[data-pile="stock"]').last().click();
  await expect(waste).toHaveCount(1);
});

/** Tirages de `Math.random` qui mélangent le paquet exactement dans l'ordre voulu. */
const randomsFor = (target: number[]): number[] => {
  const deck = Array.from({ length: 52 }, (_, index) => index);
  const randoms: number[] = [];
  for (let index = 51; index > 0; index--) {
    const other = deck.indexOf(target[index]);
    randoms.push((other + 0.5) / (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  return randoms;
};

/** Donne gagnée d'avance : les petites cartes sur les colonnes, les grandes au talon. */
const easyDeck = (): number[] => {
  const byRank = Array.from({ length: 52 }, (_, index) => (index % 4) * 13 + Math.floor(index / 4));
  const low = byRank.slice(0, 28);
  const columns: number[][] = Array.from({ length: 7 }, () => []);
  for (let depth = 0; depth < 7; depth++) {
    for (let column = depth; column < 7; column++) columns[column].unshift(low.shift()!);
  }
  const drawn: number[] = [];
  for (let index = 28; index < 52; index += 3) drawn.push(...byRank.slice(index, index + 3).reverse());
  return [...drawn.reverse(), ...columns.reverse().flat()];
};

test('une partie gagnée fait rebondir les cartes, puis propose de rejouer', async ({ xp, page }) => {
  await page.evaluate((randoms) => {
    const original = Math.random;
    (window as unknown as { stackDeck: () => void }).stackDeck = () => {
      const queue = [...randoms];
      Math.random = () => queue.shift() ?? original();
    };
  }, randomsFor(easyDeck()));
  await xp.run('sol');
  const game = xp.window('Solitaire');
  await expect(game.locator('[data-pile="stock"]')).toHaveCount(24);
  // D'un seul geste : un bruit du disque tirerait au sort entre les deux.
  await page.evaluate(() => {
    (window as unknown as { stackDeck: () => void }).stackDeck();
    (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', code: 'F2', bubbles: true, cancelable: true }));
  });

  const home = game.locator('[data-pile^="foundation"]');
  const slot = game.getByRole('button', { name: 'Talon' });
  const sendHome = () => slot.dispatchEvent('contextmenu');
  for (let depth = 0; depth < 7; depth++) {
    await sendHome();
    for (let column = depth + 1; column < 7; column++) await game.locator(`[data-pile="tableau-${column}"]`).last().click();
  }
  await expect(home).toHaveCount(28);
  for (let count = 0; count < 8; count++) {
    await game.locator('[data-pile="stock"]').last().click();
    await sendHome();
  }
  await expect(home).toHaveCount(52);
  await expect(game.locator('canvas')).toBeVisible();
  await game.locator('canvas').click();
  await xp.dialog('Solitaire').getByRole('button', { name: 'Oui' }).click();
  await expect(home).toHaveCount(0);
});

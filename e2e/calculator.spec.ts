import { expect, test } from './fixtures';

test('la Calculatrice compte au clavier comme à la souris', async ({ xp, page }) => {
  await xp.run('calc');
  const calculator = xp.window('Calculatrice');
  await calculator.click({ position: { x: 20, y: 90 } });
  await page.keyboard.type('12*3');
  await calculator.getByRole('button', { name: '=', exact: true }).click();
  await expect(calculator.getByRole('status').or(calculator.locator('output'))).toHaveText('36,');
});

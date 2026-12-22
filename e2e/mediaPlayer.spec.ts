import { expect, test } from './fixtures';

test('lire tout un dossier de musique, avancer, mettre en pause', async ({ xp }) => {
  // Chaque morceau est synthétisé à la volée : plusieurs secondes sur une machine chargée.
  test.slow();
  await xp.run('"C:\\Mes documents\\Ma musique"');
  await xp.window('Ma musique').getByRole('button', { name: 'Lire tout' }).click();
  const player = xp.window('Lecteur Windows Media');
  const status = player.getByRole('status');
  await expect(status).toContainText('Morceau : Autoroute 2001', { timeout: 15_000 });
  await expect(status).toContainText(/00:0[1-9]/);
  await expect(player.getByRole('listitem')).toHaveCount(4);

  await player.getByRole('button', { name: 'Suivant', exact: true }).click();
  await expect(status).toContainText('Morceau : Colline verte', { timeout: 15_000 });
  await player.getByRole('button', { name: 'Pause' }).click();
  await expect(status).toContainText('En pause');

  // Ouvrir un autre morceau réutilise la même fenêtre.
  await xp.taskbarButton('Ma musique').click();
  await xp.window('Ma musique').getByText('Lettre à Élise').dblclick();
  await expect(status).toContainText('Morceau : Lettre à Élise', { timeout: 15_000 });
  await expect(player.getByRole('listitem')).toHaveCount(1);
  await player.getByRole('button', { name: 'Arrêter' }).click();
  await expect(status).toContainText('Prêt');
});

test('les sons de Windows se lisent aussi', async ({ xp }) => {
  await xp.run('"C:\\WINDOWS\\Media\\ding.wav"');
  await expect(xp.window('Lecteur Windows Media').getByRole('status')).toContainText('Morceau : ding');
});

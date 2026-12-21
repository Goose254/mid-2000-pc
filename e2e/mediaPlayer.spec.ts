import { expect, test } from './fixtures';

test('lire tout un dossier de musique, avancer, mettre en pause', async ({ xp }) => {
  await xp.run('"C:\\Mes documents\\Ma musique"');
  await xp.window('Ma musique').getByRole('button', { name: 'Lire tout' }).click();
  const player = xp.window('Lecteur Windows Media');
  const status = player.getByRole('status');
  await expect(status).toContainText(/Lecture : .*Autoroute 2001/);
  await expect(status).toContainText(/00:0[1-9] \/ 00:4\d/);
  await expect(player.getByRole('listitem')).toHaveCount(4);

  await player.getByRole('button', { name: 'Suivant', exact: true }).click();
  await expect(status).toContainText(/Lecture : .*Colline verte/);
  await player.getByRole('button', { name: 'Pause' }).click();
  await expect(status).toContainText('En pause');

  // Ouvrir un autre morceau réutilise la même fenêtre.
  await xp.taskbarButton('Ma musique').click();
  await xp.window('Ma musique').getByText('Lettre à Élise').dblclick();
  await expect(status).toContainText(/Lecture : .*Lettre à Élise/);
  await expect(player.getByRole('listitem')).toHaveCount(1);
  await player.getByRole('button', { name: 'Arrêter' }).click();
  await expect(status).toContainText('Prêt');
});

test('les sons de Windows se lisent aussi', async ({ xp }) => {
  await xp.run('"C:\\WINDOWS\\Media\\ding.wav"');
  await expect(xp.window('Lecteur Windows Media').getByRole('status')).toContainText('Lecture : ding');
});

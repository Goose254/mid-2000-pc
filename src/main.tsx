import { openDisk } from './common/fs/persistence';
import { settle } from './common/network/presence';
import { keepHistoryButtons } from './common/utils/historyButtons';

keepHistoryButtons();

// Quel ordinateur est cette page ? Puis les stores lisent le disque dès qu'ils
// sont chargés : l'application attend qu'il soit ouvert.
void settle().then(async (isHere) => {
  if (!isHere) {
    const { showAway } = await import('./away');
    showAway();
    return;
  }
  await openDisk();
  const { start } = await import('./start');
  start();
});

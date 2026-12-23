import { openDisk } from './common/fs/persistence';

// Les stores lisent le disque dès qu'ils sont chargés : l'application attend qu'il soit ouvert.
void openDisk()
  .then(() => import('./start'))
  .then(({ start }) => start());

/** Journal des appels : un fichier texte du disque virtuel, comme celui de Windows. */
import { getParentPath, useFsStore } from '@/common/fs';
import i18n from '@/i18n';
import type { Entry } from './settings';
import { formatDuration } from './numbers';

export const LOG_PATH = 'C:\\Documents and Settings\\Utilisateur\\Application Data\\Microsoft\\Dialer\\Utilisateur_call_log.txt';

const read = (): string => {
  const fs = useFsStore.getState();
  return fs.exists(LOG_PATH) ? fs.readFile(LOG_PATH) : '';
};

const write = (text: string): void => {
  const fs = useFsStore.getState();
  fs.mkdir(getParentPath(LOG_PATH)!, { recursive: true });
  fs.writeFile(LOG_PATH, text);
};

/** Le Bloc-notes a besoin d'un fichier, même vide. */
export const ensureLog = (): void => {
  if (!useFsStore.getState().exists(LOG_PATH)) write('');
};

export const logCall = ({ name, address }: Entry, seconds: number, result: string): void => {
  const date = new Date().toLocaleString(i18n.language);
  const t = i18n.getFixedT(null, 'PhoneDialer');
  write(`${read()}${[date, t('log.outgoing'), name, address, result, formatDuration(seconds)].join('\t')}\r\n`);
};

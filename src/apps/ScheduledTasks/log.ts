import i18n from '@/i18n';
import { FsError, useFsStore } from '@/common/fs';
import { systemDate } from '@/common/utils/systemClock';

export const LOG_PATH = 'C:\\WINDOWS\\SchedLgU.Txt';
/** Le journal de Windows tient dans 32 Ko : les plus anciennes lignes s'en vont. */
const MAX_LINES = 200;

const text = (key: string, values?: Record<string, string>): string => i18n.t(`ScheduledTasks:log.${key}`, values);

/** Ajoute une opération au journal du Planificateur, avec la date et l'heure. */
export const writeLog = (key: string, values: Record<string, string> = {}): void => {
  const now = systemDate();
  const language = i18n.language;
  const stamp = {
    date: new Intl.DateTimeFormat(language, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(now),
    time: new Intl.DateTimeFormat(language, { timeStyle: 'medium' }).format(now),
  };
  const fs = useFsStore.getState();
  try {
    const before = fs.exists(LOG_PATH) ? fs.readFile(LOG_PATH) : '';
    // La marque de fin reste après la dernière opération.
    const lines = before.split(/\r?\n/).filter((line) => line !== '' && !line.startsWith('['));
    lines.push(...text(key, { ...values, ...stamp }).split('\n'));
    fs.writeFile(LOG_PATH, [...lines.slice(-MAX_LINES), text('end'), ''].join('\r\n'));
  } catch (error) {
    // Disque plein ou dossier supprimé : la tâche s'exécute quand même.
    if (!(error instanceof FsError)) throw error;
  }
};

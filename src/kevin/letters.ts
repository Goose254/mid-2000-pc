/** Ce que Kévin écrit : quand il appelle au secours, quand son père est passé, et quand on a touché à son site. */
import i18n from 'i18next';

import type { Attachment, Message } from '@/apps/Mail/mailStore';
import { FRIENDS } from '@/common/stores/contactsStore';
import { systemNow } from '@/common/utils/systemClock';
import type { Letter } from './visit';

type Written = Pick<Message, 'fromName' | 'from' | 'subject' | 'body' | 'time' | 'attachments' | 'isAboutComputer'>;

const t = (key: string, values: Record<string, unknown> = {}): string => i18n.t(`kevin:${key}`, { ...values, interpolation: { escapeValue: false } });

/** Il tape vite ; pour son site, il lui faut d'abord un coup de téléphone. */
const WRITING_MS = 45_000;
const CALL_MS = 180_000;

const codes = (): Attachment => {
  const content = t('codes.text').replace(/\n/g, '\r\n');
  return { name: t('codes.name'), size: content.length, content };
};

export const writeLetter = (letter: Letter, user: string): Written => {
  const base = { fromName: i18n.t('contacts.kevin'), from: FRIENDS.kevin, attachments: [] };
  if (letter.kind === 'arrival') return { ...base, subject: t('letter.arrival.subject'), body: t('letter.arrival.body', { user }), time: systemNow() - WRITING_MS, isAboutComputer: true };
  // Fini à l'heure réelle : l'horloge de son ordinateur n'est pas forcément celle du vôtre.
  const time = letter.time + systemNow() - Date.now();
  if (letter.kind === 'site') return { ...base, subject: t('letter.site.subject'), body: t('letter.site.body'), time: time + CALL_MS };
  const { outcome, findings } = letter.report;
  // Quand son père joue, il ne reste rien à raconter du reste.
  const told = outcome === 'honest' ? [] : findings.map((finding) => t(`letter.finding.${finding}`));
  return {
    ...base,
    subject: t(`letter.${outcome}.subject`),
    body: [t(`letter.${outcome}.start`), ...told, t(`letter.${outcome}.end`)].join('\n\n'),
    time: time + WRITING_MS,
    attachments: outcome === 'fooled' || outcome === 'honest' ? [codes()] : [],
    isAboutComputer: outcome === 'caught',
  };
};

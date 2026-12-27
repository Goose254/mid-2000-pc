/** Ce que Mamie Josette écrit : quand elle confie son ordinateur, puis quand elle l'a retrouvé. */
import i18n from 'i18next';

import type { Attachment, Message } from '@/apps/Mail/mailStore';
import { FRIENDS } from '@/common/stores/contactsStore';
import { systemNow } from '@/common/utils/systemClock';
import { photoName, photoUrl } from './photos';
import { isRepaired, Letter } from './visit';

type Written = Pick<Message, 'fromName' | 'from' | 'subject' | 'body' | 'time' | 'attachments' | 'isAboutComputer'>;

const t = (key: string): string => i18n.t(`josette:letter.${key}`);

/** Le temps qu'elle l'allume et qu'elle retrouve ses lunettes. */
const WRITING_MS = 60_000;

const thanks = (): Attachment[] => {
  const picture = photoUrl('merci');
  const recipe = i18n.t('josette:document.tart.text').replace(/\n/g, '\r\n');
  return [
    { name: photoName('merci'), size: 71_189, content: '', dataUrl: picture },
    { name: i18n.t('josette:document.tart.name'), size: recipe.length, content: recipe },
  ];
};

export const writeLetter = (letter: Letter): Written => {
  const base = { fromName: i18n.t('contacts.josette'), from: FRIENDS.josette };
  if (letter.kind === 'arrival') return { ...base, subject: t('arrival.subject'), body: t('arrival.body'), time: systemNow() - WRITING_MS, attachments: [], isAboutComputer: true };
  const { report, time } = letter;
  const outcome = isRepaired(report) ? 'happy' : 'back';
  const remarks = report.troubles.map((trouble) => t(`trouble.${trouble}`));
  return {
    ...base,
    subject: t(`${outcome}.subject`),
    body: [t(`${outcome}.start`), ...remarks, t(`${outcome}.end`)].join('\n\n'),
    // Rendu à l'heure réelle : l'horloge de son ordinateur n'est pas forcément celle du vôtre.
    time: time + systemNow() - Date.now() + WRITING_MS,
    attachments: outcome === 'happy' ? thanks() : [],
    isAboutComputer: outcome === 'back',
  };
};

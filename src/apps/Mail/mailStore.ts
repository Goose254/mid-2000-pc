/** Boîte aux lettres d'Outlook Express et le petit monde qui y répond. */
import i18n from '@/i18n';
import { homePageUrl, mentionsHomePage } from '@/apps/HomePage/address';
import { friendOf, FRIENDS, isAddress, useContactsStore } from '@/common/stores/contactsStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { guestAt, GUESTS } from '@/common/guests/guests';
import { currentMachine, GuestId, isGuest } from '@/common/network/machine';
import { useUsersStore } from '@/common/stores/usersStore';
import { noteGuest, noteMoment, tried, useTriedStore } from '@/common/tips/triedStore';
import { systemNow } from '@/common/utils/systemClock';
import { writeLetter as writeFromJosette } from '@/josette/letters';
import { takeLetters as takeFromJosette } from '@/josette/visit';
import { writeLetter as writeFromKevin } from '@/kevin/letters';
import { takeLetters as takeFromKevin } from '@/kevin/visit';

export const FOLDERS = ['inbox', 'outbox', 'sent', 'deleted', 'drafts'] as const;
export type MailFolder = (typeof FOLDERS)[number];

export interface Attachment {
  name: string;
  size: number;
  /** Comme un fichier du disque : texte (ou `builtin:`), et image éventuelle. */
  content: string;
  dataUrl?: string;
}

export interface Message {
  id: string;
  folder: MailFolder;
  fromName: string;
  from: string;
  to: string;
  cc: string;
  subject: string;
  body: string;
  time: number;
  isRead: boolean;
  isFlagged?: boolean;
  isUrgent?: boolean;
  /** On y confie son ordinateur : le message mène à lui. */
  isAboutComputer?: boolean;
  attachments: Attachment[];
}

/** Ce que l'on écrit dans la fenêtre « Nouveau message ». */
export type Draft = Pick<Message, 'to' | 'cc' | 'subject' | 'body' | 'attachments' | 'isUrgent'>;

interface MailData {
  messages: Message[];
  /** Réponses en route : elles arrivent au premier « Envoyer/Recevoir » après leur heure. */
  coming: Message[];
  isSeeded: boolean;
  /** Toile 2000 a annoncé la page perso. */
  hasPageNews: boolean;
  /** Julien a écrit à qui a démarré sa disquette. */
  hasFloppyNews: boolean;
}

export const useMailStore = createSettingsStore<MailData>('mid-2000-pc-mail-v1', { messages: [], coming: [], isSeeded: false, hasPageNews: false, hasFloppyNews: false });

const HOUR = 3_600_000;
/** Un correspondant met de une à trois minutes à répondre. */
const REPLY_MS = [60_000, 110_000, 170_000];

let count = 0;
const newId = (): string => `${Date.now().toString(36)}-${count++}`;
const t = (key: string, options: Record<string, unknown> = {}): string =>
  i18n.t(`Mail:${key}`, { ...options, interpolation: { escapeValue: false } });

/** Adresse de l'utilisateur, déduite du nom de son compte Windows. */
export const ownAccount = (): { name: string; address: string } => {
  const { users, currentUserId } = useUsersStore.getState();
  const name = users.find(({ id }) => id === currentUserId)?.name ?? i18n.t('defaultUser');
  const box = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
  const machine = currentMachine();
  return { name, address: isGuest(machine) ? FRIENDS[machine] : `${box || 'utilisateur'}@toile2000.pc` };
};

const incoming = (message: Pick<Message, 'fromName' | 'from' | 'subject' | 'body' | 'time'> & Partial<Message>): Message => ({
  id: newId(),
  folder: 'inbox',
  to: ownAccount().address,
  cc: '',
  isRead: false,
  attachments: [],
  ...message,
});

/** Ce que Mamie Josette et Kévin ont écrit au sujet de leur ordinateur ; une lettre encore en route attend son heure. */
const collectLetters = (): void => {
  if (currentMachine() !== 'bureau') return;
  const letters = [...takeFromKevin().map((letter) => writeFromKevin(letter, ownAccount().name)), ...takeFromJosette().map(writeFromJosette)].map(incoming);
  if (letters.length === 0) return;
  const { settings, change } = useMailStore.getState();
  const now = systemNow();
  change({
    messages: [...letters.filter(({ time }) => time <= now), ...settings.messages],
    coming: [...settings.coming, ...letters.filter(({ time }) => time > now)],
  });
};

/** Premier démarrage : la lettre de bienvenue de Microsoft et quelques nouvelles. */
export const seedMailbox = (): void => {
  const now = systemNow();
  const seed = (key: string, from: string, hours: number, more: Partial<Message> = {}) =>
    incoming({ fromName: t(`seed.${key}.from`), from, subject: t(`seed.${key}.subject`), body: t(`seed.${key}.body`, { user: ownAccount().name, url: homePageUrl() }), time: now - hours * HOUR, ...more });
  const announce = (news: 'hasPageNews' | 'hasFloppyNews', message: Message) => {
    const { settings, change } = useMailStore.getState();
    if (!settings[news]) change({ [news]: true, messages: [message, ...settings.messages] });
  };
  // Les boîtes d'avant la page perso la reçoivent aussi.
  announce('hasPageNews', seed('page', 'lettre@toile2000.pc', 0.2));
  if ('disquette-julien' in useTriedStore.getState().settings.tried) announce('hasFloppyNews', seed('floppy', FRIENDS.julien, 0.1));
  collectLetters();
  const { settings, change } = useMailStore.getState();
  if (settings.isSeeded) return;
  change({
    isSeeded: true,
    messages: [
      seed('kevin', FRIENDS.kevin, 1.5),
      seed('josette', FRIENDS.josette, 5, {
        attachments: [{ name: t('seed.josette.picture'), size: 71189, content: 'builtin:lagoon' }],
      }),
      seed('newsletter', 'lettre@toile2000.pc', 26),
      seed('chain', FRIENDS.sophie, 50, { isUrgent: true, isRead: true }),
      seed('welcome', 'msoe@microsoft.com', 74, { isRead: true }),
      ...settings.messages,
    ],
  });
};

export const updateMessages = (ids: string[], changes: Partial<Message>): void => {
  const { settings, change } = useMailStore.getState();
  change({ messages: settings.messages.map((message) => (ids.includes(message.id) ? { ...message, ...changes } : message)) });
};

/** Supprimer envoie dans « Éléments supprimés » ; y supprimer encore est définitif. */
export const deleteMessages = (ids: string[]): void => {
  const { settings, change } = useMailStore.getState();
  change({
    messages: settings.messages
      .filter((message) => !(ids.includes(message.id) && message.folder === 'deleted'))
      .map((message) => (ids.includes(message.id) ? { ...message, folder: 'deleted' as const } : message)),
  });
};

/** Destinataires d'un champ « À » : des adresses, ou des noms du carnet d'adresses. */
export const recipientsOf = (field: string): { address: string; isKnown: boolean }[] =>
  field
    .split(/[;,]/)
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text) => {
      const bare = text.match(/<([^>]+)>/)?.[1] ?? text;
      const contact = useContactsStore.getState().settings.contacts.find(({ name }) => name.toLowerCase() === text.toLowerCase());
      const address = contact?.address ?? bare;
      return { address, isKnown: isAddress(address) };
    });

/** Range un brouillon dans un dossier ; `id` remplace un brouillon déjà enregistré. */
export const storeDraft = (draft: Draft, folder: 'outbox' | 'drafts', id?: string): void => {
  const { settings, change } = useMailStore.getState();
  const { name, address } = ownAccount();
  const message: Message = { ...draft, id: id ?? newId(), folder, fromName: name, from: address, time: systemNow(), isRead: true };
  change({ messages: [message, ...settings.messages.filter((other) => other.id !== id)] });
};

export const quote = (message: Message): string =>
  [
    '',
    '',
    `----- ${t('quote.original')} -----`,
    `${t('from')} ${message.fromName} <${message.from}>`,
    `${t('to')} ${message.to}`,
    `${t('sentDate')} ${formatMailDate(message.time, 'full')}`,
    `${t('subject')} ${message.subject}`,
    '',
    ...message.body.split('\n').map((line) => `> ${line}`),
  ].join('\n');

export const formatMailDate = (time: number, style: 'short' | 'full' = 'short'): string =>
  new Intl.DateTimeFormat(i18n.language, { dateStyle: style, timeStyle: 'short' }).format(time);

/** « Re : » et « Fw: » ne s'empilent pas. */
export const prefixSubject = (prefix: 'Re' | 'Fw', subject: string): string =>
  `${prefix}: ${subject.replace(/^((re|fw|tr)\s*:\s*)+/i, '')}`;

/** On lui parle de son ordinateur : il est encore là, ou tout est à refaire. */
const aboutTheirComputer = (guest: GuestId, message: Message, now: number): Message => {
  const { isHere } = GUESTS[guest].readVisit();
  if (!isHere) GUESTS[guest].comeAgain();
  return incoming({
    fromName: i18n.t(`contacts.${guest}`),
    from: FRIENDS[guest],
    subject: prefixSubject('Re', message.subject),
    body: `${i18n.t(`${guest}:letter.${isHere ? 'waiting' : 'again'}`)}\n${quote(message)}`,
    time: now + REPLY_MS[0],
    isAboutComputer: true,
  });
};

/** Ordinateur auquel mène une lettre ; les plus anciennes de Mamie Josette ne le disaient que par leur objet. */
export const computerOf = ({ isAboutComputer, from, folder, subject }: Message): GuestId | null => {
  if (currentMachine() !== 'bureau') return null;
  const isOldLetter = folder === 'inbox' && from === FRIENDS.josette && ['arrival', 'back'].some((letter) => subject === i18n.t(`josette:letter.${letter}.subject`));
  return isAboutComputer || isOldLetter ? guestAt(from) : null;
};

/** Réponse d'un ami : elle dépend de ce qu'il a déjà écrit, et d'un mot du message. */
const replyOf = (message: Message, address: string, answered: number): Message | null => {
  const friend = friendOf(address);
  const now = systemNow();
  if (!friend) {
    if (/@(microsoft\.com|toile2000\.pc)$/i.test(address) && /^(msoe|lettre)@/i.test(address)) return null;
    return incoming({
      fromName: 'Mail Delivery Subsystem',
      from: 'postmaster@toile2000.pc',
      subject: t('bounce.subject'),
      body: t('bounce.body', { address, subject: message.subject }),
      time: now,
    });
  }
  const text = `${message.subject} ${message.body.split('\n-----')[0]}`.toLowerCase();
  // « .pc » finit toutes les adresses d'ici : elles ne comptent pas.
  const guest = guestAt(address);
  if (guest && currentMachine() === 'bureau' && /\b(ordi(nateur)?|pc|computer)\b/.test(text.replace(/\S+\.pc\S*/g, ''))) return aboutTheirComputer(guest, message, now);
  const variant = mentionsHomePage(text) ? 'page' : text.includes('?') ? 'question' : ['first', 'second', 'third'][answered % 3];
  return incoming({
    fromName: i18n.t(`contacts.${friend}`),
    from: address,
    subject: prefixSubject('Re', message.subject),
    body: `${t(`reply.${friend}.${variant}`, { user: ownAccount().name })}\n${quote({ ...message, body: message.body.split('\n\n-----')[0] })}`,
    time: now + REPLY_MS[answered % REPLY_MS.length],
  });
};

/** « Envoyer/Recevoir » : vide la Boîte d'envoi, puis relève le courrier arrivé. */
export const sendAndReceive = (): { sent: number; received: number } => {
  collectLetters();
  const { settings, change } = useMailStore.getState();
  const now = systemNow();
  const own = ownAccount().address;
  const outgoing = settings.messages.filter(({ folder }) => folder === 'outbox');
  const arrivals: Message[] = [];
  let answered = settings.messages.filter(({ folder }) => folder === 'sent').length;
  for (const message of outgoing) {
    for (const { address } of recipientsOf(`${message.to};${message.cc}`)) {
      const friend = friendOf(address);
      if (friend && mentionsHomePage(message.body)) noteGuest(friend);
      if (address.toLowerCase() === own) arrivals.push(incoming({ ...message, id: newId(), folder: 'inbox', isRead: false, time: now }));
      else {
        const reply = replyOf(message, address, answered);
        if (reply) arrivals.push(reply);
        if (reply) tried(friend ? 'outlook-envoyer-ami' : 'courrier-inconnu');
      }
    }
    answered++;
  }
  if (outgoing.length > 0) noteMoment('mail');
  const coming = [...settings.coming, ...arrivals];
  const received = coming.filter(({ time }) => time <= now);
  change({
    messages: [...received, ...settings.messages.map((message) => (message.folder === 'outbox' ? { ...message, folder: 'sent' as const, time: now } : message))],
    coming: coming.filter(({ time }) => time > now),
  });
  return { sent: outgoing.length, received: received.length };
};

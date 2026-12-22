/** Répondre et transférer, depuis la fenêtre principale comme depuis celle d'un message. */
import { openMail } from './openMail';
import { Message, ownAccount, prefixSubject, quote } from './mailStore';

export type ReplyKind = 'reply' | 'replyAll' | 'forward';

export const answer = (pid: string, message: Message, kind: ReplyKind): void => {
  if (kind === 'forward') {
    openMail(pid, { subject: prefixSubject('Fw', message.subject), body: quote(message), attachments: message.attachments });
    return;
  }
  const own = ownAccount().address;
  const others = `${message.to};${message.cc}`.split(/[;,]/).map((text) => text.trim()).filter((text) => text && text.toLowerCase() !== own);
  openMail(pid, {
    to: message.from === own ? message.to : message.from,
    cc: kind === 'replyAll' ? others.filter((text) => text !== message.from).join('; ') : '',
    subject: prefixSubject('Re', message.subject),
    body: quote(message),
  });
};

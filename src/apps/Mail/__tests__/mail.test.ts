import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '@/i18n';
import { homePageUrl } from '@/apps/HomePage/address';
import { FRIENDS } from '@/common/stores/contactsStore';
import { useTriedStore } from '@/common/tips/triedStore';
import { deleteMessages, Draft, ownAccount, prefixSubject, recipientsOf, seedMailbox, sendAndReceive, storeDraft, useMailStore } from '../mailStore';

const draft = (changes: Partial<Draft>): Draft => ({ to: '', cc: '', subject: 'Essai', body: 'Bonjour', attachments: [], ...changes });
const inFolder = (folder: string) => useMailStore.getState().settings.messages.filter((message) => message.folder === folder);

beforeAll(() => i18n.changeLanguage('fr'));

describe('Outlook Express', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useMailStore.getState().change({ messages: [], coming: [], isSeeded: false, hasPageNews: false, hasFloppyNews: false });
    useTriedStore.getState().change({ tried: {} });
  });

  it('remplit la boîte une seule fois', () => {
    seedMailbox();
    const count = inFolder('inbox').length;
    seedMailbox();
    expect(count).toBeGreaterThan(3);
    expect(inFolder('inbox')).toHaveLength(count);
  });

  it('annonce la page perso, une fois, même aux boîtes déjà remplies', () => {
    useMailStore.getState().change({ isSeeded: true });
    seedMailbox();
    seedMailbox();
    expect(inFolder('inbox')).toHaveLength(1);
    expect(inFolder('inbox')[0].body).toContain(homePageUrl());
  });

  it('Julien écrit à qui a démarré sa disquette, une fois', () => {
    const fromJulien = () => inFolder('inbox').filter(({ from }) => from === FRIENDS.julien);
    seedMailbox();
    expect(fromJulien()).toHaveLength(0);
    useTriedStore.getState().change({ tried: { 'disquette-julien': 1 } });
    seedMailbox();
    seedMailbox();
    expect(fromJulien()).toHaveLength(1);
    expect(fromJulien()[0].body).toContain('troisième tiret');
  });

  it('un ami qui reçoit l’adresse de la page perso va la voir', () => {
    useTriedStore.getState().change({ guests: [] });
    storeDraft(draft({ to: `${FRIENDS.josette}; personne@ailleurs.pc`, body: `Ma page : ${homePageUrl()}` }), 'outbox');
    sendAndReceive();
    expect(useTriedStore.getState().settings).toMatchObject({ guests: ['josette'], moments: { mail: expect.any(Number) } });
    vi.advanceTimersByTime(200_000);
    sendAndReceive();
    expect(inFolder('inbox').find(({ from }) => from === FRIENDS.josette)?.body).toContain('IMPRIMÉ EN ENTIER');
  });

  it('un ami répond, plus tard', () => {
    storeDraft(draft({ to: FRIENDS.kevin }), 'outbox');
    expect(sendAndReceive()).toEqual({ sent: 1, received: 0 });
    expect(inFolder('sent')).toHaveLength(1);
    vi.advanceTimersByTime(200_000);
    expect(sendAndReceive()).toEqual({ sent: 0, received: 1 });
    expect(inFolder('inbox')[0]).toMatchObject({ from: FRIENDS.kevin, subject: 'Re: Essai', isRead: false });
  });

  it('une adresse inconnue renvoie le message, sa propre adresse le reçoit', () => {
    storeDraft(draft({ to: `personne@ailleurs.pc; ${ownAccount().address}` }), 'outbox');
    expect(sendAndReceive().received).toBe(2);
    expect(inFolder('inbox').map(({ from }) => from).sort()).toEqual(['postmaster@toile2000.pc', ownAccount().address].sort());
  });

  it('comprend les noms du carnet et refuse le reste', () => {
    expect(recipientsOf('Sophie; a@b.pc, n’importe quoi')).toEqual([
      { address: FRIENDS.sophie, isKnown: true },
      { address: 'a@b.pc', isKnown: true },
      { address: 'n’importe quoi', isKnown: false },
    ]);
  });

  it('un brouillon repris ne se dédouble pas ; supprimer deux fois est définitif', () => {
    storeDraft(draft({}), 'drafts', 'x');
    storeDraft(draft({ body: 'suite' }), 'drafts', 'x');
    expect(inFolder('drafts')).toHaveLength(1);
    deleteMessages(['x']);
    expect(inFolder('deleted')).toHaveLength(1);
    deleteMessages(['x']);
    expect(inFolder('deleted')).toHaveLength(0);
  });

  it('les préfixes ne s’empilent pas', () => {
    expect(prefixSubject('Re', 'Re: RE : Fw: Salut')).toBe('Re: Salut');
  });
});

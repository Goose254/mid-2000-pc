import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FRIENDS } from '@/common/stores/contactsStore';
import { deleteMessages, Draft, ownAccount, prefixSubject, recipientsOf, seedMailbox, sendAndReceive, storeDraft, useMailStore } from '../mailStore';

const draft = (changes: Partial<Draft>): Draft => ({ to: '', cc: '', subject: 'Essai', body: 'Bonjour', attachments: [], ...changes });
const inFolder = (folder: string) => useMailStore.getState().settings.messages.filter((message) => message.folder === folder);

describe('Outlook Express', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useMailStore.getState().change({ messages: [], coming: [], isSeeded: false });
  });

  it('remplit la boîte une seule fois', () => {
    seedMailbox();
    const count = inFolder('inbox').length;
    seedMailbox();
    expect(count).toBeGreaterThan(3);
    expect(inFolder('inbox')).toHaveLength(count);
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

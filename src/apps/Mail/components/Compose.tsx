import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './mail.module.scss';

import { fileIconSet, formatDiskSize, pickIcon } from '@/apps/Explorer/model';
import { getBaseName, useFsStore } from '@/common/fs';
import { useAppsStore } from '@/common/stores/appsStore';
import { isAddress, saveContact, useContactsStore } from '@/common/stores/contactsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { Input } from '@/components/atoms/Input/Input';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import AttachIcon from '@/assets/icons/mail-attachment.svg';
import AddressesIcon from '@/assets/icons/mail-addresses.svg';
import SendIcon from '@/assets/icons/mail-forward.svg';
import { Draft, recipientsOf, storeDraft } from '../mailStore';
import { ToolButton } from './ToolButton';

/** Au-delà, une pièce jointe ne tiendrait pas dans le stockage du navigateur. */
const MAX_ATTACHMENT = 400_000;

type OpenDialog = 'unsaved' | 'attach' | 'contacts' | 'noSubject' | { text: string; then?: () => void };

interface ComposeProps {
  windowId: string;
  draft: Partial<Draft>;
  /** Message des Brouillons repris ici. */
  draftId?: string;
}

/** Fenêtre « Nouveau message ». */
export const Compose: React.FC<ComposeProps> = ({ windowId, draft: initial, draftId }) => {
  const { t } = useTranslation('Mail');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [draft, setDraft] = useState<Draft>({ to: '', cc: '', subject: '', body: '', attachments: [], ...initial });
  const [isModified, setIsModified] = useState(false);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const contacts = useContactsStore((state) => state.settings.contacts);
  const proceedRef = useRef<() => void>(() => undefined);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const close = () => useWindowsStore.getState().closeWindow(windowId);

  const edit = (changes: Partial<Draft>) => {
    setDraft({ ...draft, ...changes });
    setIsModified(true);
  };

  // Une réponse a déjà son destinataire : on écrit tout de suite, au-dessus du texte cité.
  const startsInBody = Boolean(initial.to && initial.subject);
  useEffect(() => {
    if (!startsInBody) return;
    bodyRef.current?.focus();
    bodyRef.current?.setSelectionRange(0, 0);
    bodyRef.current?.scrollTo(0, 0);
  }, [startsInBody]);

  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, {
      title: draft.subject || t('newMessage'),
      beforeClose: (proceed) => {
        if (!isModified) return true;
        proceedRef.current = proceed;
        setDialog('unsaved');
        return false;
      },
    });
  }, [windowId, draft.subject, isModified, t]);

  const deliver = () => {
    storeDraft(draft, 'outbox', draftId);
    // L'envoi part de la fenêtre principale, comme le vrai : elle relève aussi le courrier.
    window.dispatchEvent(new Event('mid2000:sendmail'));
    close();
  };
  const send = () => {
    const recipients = recipientsOf(`${draft.to};${draft.cc}`);
    const unknown = recipients.find(({ isKnown }) => !isKnown);
    if (recipients.length === 0) setDialog({ text: t('noRecipient') });
    else if (unknown) setDialog({ text: t('unknownRecipient', { name: unknown.address }) });
    else if (draft.subject.trim() === '') setDialog('noSubject');
    else deliver();
  };
  const save = () => {
    storeDraft(draft, 'drafts', draftId);
    setIsModified(false);
  };
  const attach = (path: string) => {
    const fs = useFsStore.getState();
    const content = fs.readFile(path);
    const dataUrl = fs.readImage(path) ?? undefined;
    const size = fs.stat(path)?.size ?? 0;
    if (size > MAX_ATTACHMENT) {
      setDialog({ text: t('tooLarge') });
      return;
    }
    edit({ attachments: [...draft.attachments, { name: getBaseName(path), size, content, ...(dataUrl?.startsWith('data:') && { dataUrl }) }] });
    setDialog(null);
  };

  useWindowKeys(windowId, { 'Ctrl+S': save, 'Ctrl+Enter': send }, dialog === null);

  return (
    <div className={styles.window}>
      <MenuBar
        menus={[
          {
            label: t('menu.file'),
            items: [
              { label: t('menu.send'), info: 'Ctrl+Enter', onClick: send },
              { label: t('menu.saveDraft'), info: 'Ctrl+S', onClick: save },
              null,
              { label: t('menu.close'), onClick: () => useWindowsStore.getState().requestCloseWindow(windowId) },
            ],
          },
          { label: t('menu.insert'), items: [{ label: t('menu.attachment'), onClick: () => setDialog('attach') }] },
          {
            label: t('menu.message'),
            items: [
              { label: t('menu.urgent'), mark: draft.isUrgent && 'check', onClick: () => edit({ isUrgent: !draft.isUrgent }) },
              { label: t('menu.recipients'), onClick: () => setDialog('contacts') },
            ],
          },
        ]}
      />
      <WindowToolbar variant="gradient" className={styles.toolbar}>
        <ToolButton icon={SendIcon} label={t('tool.send')} onClick={send} />
        <MenuSeparator direction="vertical" />
        <ToolButton icon={AttachIcon} label={t('tool.attach')} onClick={() => setDialog('attach')} />
        <ToolButton icon={AddressesIcon} label={t('tool.recipients')} onClick={() => setDialog('contacts')} />
      </WindowToolbar>
      <div className={styles.composeFields}>
        <label>
          {t('to')}
          <Input value={draft.to} autoFocus={!startsInBody} onChange={({ target }) => edit({ to: target.value })} />
        </label>
        <label>
          {t('cc')}
          <Input value={draft.cc} onChange={({ target }) => edit({ cc: target.value })} />
        </label>
        <label>
          {t('subject')}
          <Input value={draft.subject} onChange={({ target }) => edit({ subject: target.value })} />
        </label>
        {draft.attachments.length > 0 && (
          <div>
            {t('attached')}
            <div className={styles.attachedFiles}>
              {draft.attachments.map((attachment, index) => (
                <button
                  key={index}
                  type="button"
                  title={t('removeAttachment')}
                  onKeyDown={({ key }) => key === 'Delete' && edit({ attachments: draft.attachments.filter((other) => other !== attachment) })}
                  onDoubleClick={() => edit({ attachments: draft.attachments.filter((other) => other !== attachment) })}
                >
                  <img src={pickIcon(fileIconSet(attachment.name), 16)} alt="" />
                  {attachment.name} ({formatDiskSize(attachment.size)})
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <textarea ref={bodyRef} className={styles.editor} aria-label={t('body')} value={draft.body} onChange={({ target }) => edit({ body: target.value })} />

      {dialog === 'unsaved' && (
        <MessageBox
          windowId={windowId}
          title="Outlook Express"
          icon="warning"
          message={t('unsaved')}
          confirmLabel={tDialog('yes')}
          onConfirm={() => {
            save();
            proceedRef.current();
          }}
          denyLabel={tDialog('no')}
          onDeny={() => proceedRef.current()}
          cancelLabel={tDialog('cancel')}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog === 'noSubject' && (
        <MessageBox
          windowId={windowId}
          title="Outlook Express"
          icon="warning"
          message={t('noSubject')}
          confirmLabel={tDialog('ok')}
          onConfirm={deliver}
          cancelLabel={tDialog('cancel')}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog === 'attach' && (
        <FileDialog windowId={windowId} mode="open" filters={[{ label: t('allFiles') }]} onSelect={attach} onClose={() => setDialog(null)} />
      )}
      {dialog === 'contacts' && (
        <FormDialog
          windowId={windowId}
          title={t('selectRecipients')}
          isValid={chosen.length > 0}
          onSubmit={() => {
            edit({ to: [...draft.to.split(/[;,]/).map((text) => text.trim()).filter(Boolean), ...chosen].join('; ') });
            setChosen([]);
          }}
          onClose={() => setDialog(null)}
        >
          <div className={styles.contactList} role="listbox" aria-multiselectable="true">
            {contacts.map(({ id, name, address }) => (
              <button
                key={id}
                type="button"
                role="option"
                aria-selected={chosen.includes(name)}
                onClick={() => setChosen(chosen.includes(name) ? chosen.filter((other) => other !== name) : [...chosen, name])}
              >
                {name} <small>{address}</small>
              </button>
            ))}
          </div>
        </FormDialog>
      )}
      {dialog && typeof dialog === 'object' && (
        <MessageBox windowId={windowId} title="Outlook Express" icon="warning" message={dialog.text} confirmLabel={tDialog('ok')} onConfirm={() => setDialog(null)} />
      )}
    </div>
  );
};

/** Ajoute l'expéditeur d'un message au Carnet d'adresses, s'il n'y est pas. */
export const addSender = (name: string, address: string): boolean => {
  const { contacts } = useContactsStore.getState().settings;
  if (!isAddress(address) || contacts.some((contact) => contact.address.toLowerCase() === address.toLowerCase())) return false;
  saveContact({ id: `${Date.now()}`, name, address });
  return true;
};

export const openAddressBook = (): void => void useAppsStore.getState().launchApp('wab.exe');

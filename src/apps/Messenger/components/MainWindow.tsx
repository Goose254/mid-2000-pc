import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './messenger.module.scss';

import type { MailLaunchArgs } from '@/apps/Mail/main';
import { useAppsStore } from '@/common/stores/appsStore';
import { Contact, isAddress, saveContact, useContactsStore } from '@/common/stores/contactsStore';
import { isOnline } from '@/common/stores/networkStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import AddIcon from '@/assets/icons/contact.png';
import MailIcon from '@/assets/icons/mail-new.svg';
import MessengerIcon from '@/assets/icons/messenger.svg';
import { isFriend, nicknameOf, Status, STATUSES, useMessengerSettings, useMessengerStore } from '../messengerStore';
import { openConversation } from '../openConversation';
import { StatusIcon } from './StatusIcon';

/** Fenêtre principale de Windows Messenger : connexion, puis liste des contacts. */
export const MessengerMainWindow: React.FC<{ windowId: string; pid: string }> = ({ windowId, pid }) => {
  const { t } = useTranslation('Messenger');
  const { t: tCommon } = useTranslation();
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { status, presence, conversations, signIn, signOut, setStatus } = useMessengerStore();
  const { settings, change } = useMessengerSettings();
  const contacts = useContactsStore((state) => state.settings.contacts);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [closed, setClosed] = useState<string[]>([]);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [dialog, setDialog] = useState<'add' | 'options' | 'about' | 'offline' | null>(null);
  const [address, setAddress] = useState('');
  const [nickname, setNickname] = useState('');
  const isConnected = status !== null && status !== 'connecting';

  const statusOf = ({ id }: Contact): Status => (isFriend(id) && !settings.blocked.includes(id) ? presence[id] : 'offline');
  const connect = () => (isOnline() ? signIn() : setDialog('offline'));
  const talk = (contact: Contact) => {
    if (isFriend(contact.id)) openConversation(contact.id);
    else useAppsStore.getState().launchApp('msimn.exe', { to: contact.address } satisfies MailLaunchArgs);
  };
  const openOptions = () => {
    setNickname(nicknameOf());
    setDialog('options');
  };
  const selected = contacts.find(({ id }) => id === selectedId);
  const statusItems = STATUSES.map((id) => ({ label: t(`status.${id}`), mark: status === id && ('bullet' as const), disabled: !isConnected, onClick: () => setStatus(id) }));

  const renderGroup = (id: 'online' | 'offline') => {
    const members = contacts.filter((contact) => (statusOf(contact) === 'offline') === (id === 'offline'));
    return (
      <div className={styles.group}>
        <button type="button" aria-expanded={!closed.includes(id)} onClick={() => setClosed(closed.includes(id) ? closed.filter((other) => other !== id) : [...closed, id])}>
          {t(`group.${id}`)} ({members.length})
        </button>
        {!closed.includes(id) &&
          members.map((contact) => (
            <button
              key={contact.id}
              type="button"
              className={styles.contact}
              title={contact.address}
              aria-pressed={contact.id === selectedId}
              onClick={() => setSelectedId(contact.id)}
              onDoubleClick={() => talk(contact)}
              onKeyDown={({ key }) => key === 'Enter' && talk(contact)}
            >
              <StatusIcon status={statusOf(contact)} />
              {contact.name}
              {!['online', 'offline'].includes(statusOf(contact)) && ` (${t(`status.${statusOf(contact)}`)})`}
              {isFriend(contact.id) && conversations[contact.id]?.isTyping && ' ...'}
            </button>
          ))}
      </div>
    );
  };

  return (
    <div className={styles.window}>
      <MenuBar
        menus={[
          {
            label: t('menu.file'),
            items: [
              { label: t('menu.signIn'), disabled: status !== null, onClick: connect },
              { label: t('menu.signOut'), disabled: status === null, onClick: signOut },
              { label: t('menu.myStatus'), disabled: !isConnected, items: statusItems },
              null,
              { label: t('menu.close'), onClick: () => useWindowsStore.getState().closeWindow(windowId) },
              { label: t('menu.exit'), onClick: () => useAppsStore.getState().killInstance(pid) },
            ],
          },
          {
            label: t('menu.actions'),
            items: [
              { label: t('menu.sendMessage'), disabled: !isConnected || !selected, onClick: () => selected && talk(selected) },
              { label: t('menu.sendMail'), disabled: !selected, onClick: () => selected && useAppsStore.getState().launchApp('msimn.exe', { to: selected.address } satisfies MailLaunchArgs) },
            ],
          },
          {
            label: t('menu.tools'),
            items: [
              { label: t('menu.addContact'), disabled: !isConnected, onClick: () => setDialog('add') },
              null,
              { label: t('menu.options'), onClick: openOptions },
            ],
          },
          { label: tCommon('helpMenu'), items: [{ label: t('menu.about'), onClick: () => setDialog('about') }] },
        ]}
      />
      <div className={styles.banner}>
        <img src={MessengerIcon} alt="" />
        <span>
          Windows <b>Messenger</b>
        </span>
      </div>
      {!isConnected ? (
        <div className={styles.signIn}>
          <img src={MessengerIcon} alt="" className={status === 'connecting' ? styles.connecting : ''} />
          {status === 'connecting' ? (
            <p role="status">{t('connecting')}</p>
          ) : (
            <button type="button" onClick={connect}>
              {t('clickToSignIn')}
            </button>
          )}
        </div>
      ) : (
        <>
          <button
            type="button"
            className={styles.me}
            title={t('menu.myStatus')}
            onClick={({ currentTarget }) => {
              const { left, bottom } = currentTarget.getBoundingClientRect();
              setMenu({ x: left + 8, y: bottom });
            }}
          >
            <StatusIcon status={status} />
            <b>{nicknameOf()}</b> ({t(`status.${status}`)}) <i />
          </button>
          <div className={styles.contacts}>
            {renderGroup('online')}
            {renderGroup('offline')}
          </div>
          <div className={styles.wishes}>
            <strong>{t('wish.title')}</strong>
            <button type="button" onClick={() => setDialog('add')}>
              <img src={AddIcon} alt="" />
              {t('wish.add')}
            </button>
            <button type="button" disabled={!selected} onClick={() => selected && talk(selected)}>
              <img src={MessengerIcon} alt="" />
              {t('wish.message')}
            </button>
            <button type="button" onClick={() => useAppsStore.getState().launchApp('msimn.exe', selected && ({ to: selected.address } satisfies MailLaunchArgs))}>
              <img src={MailIcon} alt="" />
              {t('wish.mail')}
            </button>
          </div>
        </>
      )}

      {menu && (
        <ContextMenu {...menu} onClose={() => setMenu(null)}>
          {statusItems.map((item) => (
            <MenuItem key={item.label} {...item} />
          ))}
        </ContextMenu>
      )}
      {dialog === 'add' && (
        <FormDialog
          windowId={windowId}
          title={t('addTitle')}
          isValid={isAddress(address)}
          onSubmit={() => {
            const text = address.trim();
            if (!contacts.some((contact) => contact.address.toLowerCase() === text.toLowerCase())) saveContact({ id: `${Date.now()}`, name: text, address: text });
            setAddress('');
          }}
          onClose={() => setDialog(null)}
        >
          <label className={styles.field}>
            {t('addPrompt')}
            <Input value={address} autoFocus onChange={({ target }) => setAddress(target.value)} />
            <small>{t('addExample')}</small>
          </label>
        </FormDialog>
      )}
      {dialog === 'options' && (
        <FormDialog windowId={windowId} title={t('optionsTitle')} isValid={nickname.trim() !== ''} onSubmit={() => change({ nickname: nickname.trim() })} onClose={() => setDialog(null)}>
          <label className={styles.field}>
            {t('nickname')}
            <Input value={nickname} autoFocus maxLength={60} onChange={({ target }) => setNickname(target.value)} />
          </label>
          <Checkbox label={t('autoSignIn')} checked={settings.signsIn} onChange={({ target }) => change({ signsIn: target.checked })} />
        </FormDialog>
      )}
      {dialog === 'offline' && (
        <MessageBox windowId={windowId} title="Windows Messenger" icon="warning" message={t('offlineError')} confirmLabel={tDialog('ok')} onConfirm={() => setDialog(null)} />
      )}
      {dialog === 'about' && <AboutDialog windowId={windowId} title={t('menu.about')} program="Windows Messenger 4.7" icon={MessengerIcon} onClose={() => setDialog(null)} />}
    </div>
  );
};

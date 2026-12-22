import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './mail.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useAppsStore } from '@/common/stores/appsStore';
import { Contact, isAddress, removeContact, saveContact, useContactsStore } from '@/common/stores/contactsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { Input } from '@/components/atoms/Input/Input';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { Textarea } from '@/components/atoms/Textarea/Textarea';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import BookIcon from '@/assets/program-icons/wab.exe_14_IDI_ICON_ABOOK-6.png';
import BookSmallIcon from '@/assets/program-icons/wab.exe_14_IDI_ICON_ABOOK-7.png';
import { FOLDER_ICONS } from '@/apps/Explorer/model';
import FindIcon from '@/assets/icons/mail-find.svg';
import PrintIcon from '@/assets/icons/web-print.svg';
import CardIcon from '@/assets/program-icons/wab.exe_14_IDI_ICON_VCARD.png';
import ContactIcon from '@/assets/icons/contact.svg';
import DeleteIcon from '@/assets/icons/mail-delete.svg';
import MailIcon from '@/assets/icons/mail-new.svg';
import PropertiesIcon from '@/assets/icons/task-properties.svg';
import type { MailLaunchArgs } from '../main';
import { ToolButton } from './ToolButton';

const EMPTY = { name: '', address: '', homePhone: '', workPhone: '', notes: '' };

/** Carnet d'adresses de Windows (`wab.exe`). */
export const AddressBookMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Mail', { keyPrefix: 'book' });
  const { t: tCommon } = useTranslation();
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const contacts = useContactsStore((state) => state.settings.contacts);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [edited, setEdited] = useState<Contact | null>(null);
  const [dialog, setDialog] = useState<'delete' | 'about' | null>(null);

  // Les contacts sont tous à l'identité principale : aucun n'est partagé.
  const [isShared, setIsShared] = useState(false);
  const [showsFolders, setShowsFolders] = useState(true);
  const filterRef = useRef<HTMLLabelElement>(null);
  const focusFilter = () => filterRef.current?.querySelector('input')?.focus();

  const listed = (isShared ? [] : contacts).filter(({ name }) => name.toLowerCase().includes(filter.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name));
  const selected = listed.find(({ id }) => id === selectedId);
  const create = () => setEdited({ id: `${Date.now()}`, ...EMPTY });
  const write = () => selected && useAppsStore.getState().launchApp('msimn.exe', { to: selected.name } satisfies MailLaunchArgs);
  const askDelete = () => selected && setDialog('delete');
  useWindowKeys(windowId, { Delete: askDelete, 'Ctrl+N': create, 'Ctrl+F': focusFilter }, !edited && !dialog);

  const title = `${t('title')} - ${t('mainIdentity')}`;
  useEffect(() => useWindowsStore.getState().updateWindow(windowId, { title }), [windowId, title]);

  const field = (key: keyof typeof EMPTY, isFocused = false) =>
    edited && (
      <label className={styles.contactField}>
        {t(key)}
        <Input value={edited[key] ?? ''} autoFocus={isFocused} onChange={({ target }) => setEdited({ ...edited, [key]: target.value })} />
      </label>
    );

  return (
    <div className={styles.window}>
      <MenuBar
        menus={[
          {
            label: t('file'),
            items: [
              { label: t('newContact'), info: 'Ctrl+N', onClick: create },
              { label: t('properties'), disabled: !selected, onClick: () => selected && setEdited(selected) },
              { label: t('delete'), disabled: !selected, onClick: askDelete },
              null,
              { label: t('exit'), onClick: () => useWindowsStore.getState().closeWindow(windowId) },
            ],
          },
          {
            label: t('edit'),
            items: [{ label: t('find'), info: 'Ctrl+F', onClick: focusFilter }],
          },
          { label: t('view'), items: [{ label: t('folders'), mark: showsFolders && 'check', onClick: () => setShowsFolders(!showsFolders) }] },
          { label: t('tools'), items: [{ label: t('sendMail'), disabled: !selected, onClick: write }] },
          { label: tCommon('helpMenu'), items: [{ label: t('about'), onClick: () => setDialog('about') }] },
        ]}
      />
      <div className={styles.bookToolbar} role="toolbar">
        <ToolButton icon={CardIcon} label={t('new')} onClick={create} />
        <ToolButton icon={PropertiesIcon} label={t('properties')} disabled={!selected} onClick={() => selected && setEdited(selected)} />
        <ToolButton icon={DeleteIcon} label={t('delete')} disabled={!selected} onClick={askDelete} />
        <ToolButton icon={FindIcon} label={t('findPeople')} onClick={focusFilter} />
        <ToolButton icon={PrintIcon} label={t('print')} disabled />
        <ToolButton icon={MailIcon} label={t('write')} disabled={!selected} onClick={write} />
      </div>
      <div className={styles.bookPanes}>
        {showsFolders && (
          <ul className={`${styles.folders} ${styles.bookFolders}`} role="tree">
            <ul role="group">
              <li role="treeitem" aria-selected={isShared}>
                <button type="button" onClick={() => setIsShared(true)}>
                  <img src={BookSmallIcon} alt="" />
                  <span>{t('shared')}</span>
                </button>
              </li>
              <li role="treeitem" aria-selected={!isShared}>
                <button type="button" onClick={() => setIsShared(false)}>
                  <img src={FOLDER_ICONS[16]} alt="" />
                  <span>{t('identity')}</span>
                </button>
              </li>
            </ul>
          </ul>
        )}
        <div>
          <label ref={filterRef} className={styles.filter}>
            {t('filter')}
            <Input value={filter} onChange={({ target }) => setFilter(target.value)} />
          </label>
          <div className={styles.list} tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th>{t('column.name')}</th>
              <th>{t('column.address')}</th>
              <th>{t('column.workPhone')}</th>
              <th>{t('column.homePhone')}</th>
            </tr>
          </thead>
          <tbody>
            {listed.map((contact) => (
              <tr key={contact.id} aria-selected={contact.id === selectedId} onMouseDown={() => setSelectedId(contact.id)} onDoubleClick={() => setEdited(contact)}>
                <td>
                  <img src={ContactIcon} alt="" />
                  {contact.name}
                </td>
                <td>{contact.address}</td>
                <td>{contact.workPhone}</td>
                <td>{contact.homePhone}</td>
              </tr>
            ))}
          </tbody>
        </table>
          </div>
        </div>
      </div>
      <WindowStatusBar>
        <StatusBarItem>{t('count', { count: listed.length })}</StatusBarItem>
      </WindowStatusBar>

      {edited && (
        <FormDialog
          windowId={windowId}
          title={t('propertiesTitle', { name: edited.name || t('newContact') })}
          isValid={edited.name.trim() !== '' && (edited.address === '' || isAddress(edited.address))}
          onSubmit={() => {
            saveContact({ ...edited, name: edited.name.trim(), address: edited.address.trim() });
            setSelectedId(edited.id);
          }}
          onClose={() => setEdited(null)}
        >
          {field('name', true)}
          {field('address')}
          {field('homePhone')}
          {field('workPhone')}
          <label className={styles.contactField}>
            {t('notes')}
            <Textarea rows={3} value={edited.notes ?? ''} onChange={({ target }) => setEdited({ ...edited, notes: target.value })} />
          </label>
        </FormDialog>
      )}
      {dialog === 'delete' && selected && (
        <MessageBox
          windowId={windowId}
          title={t('title')}
          icon="warning"
          message={t('confirmDelete', { name: selected.name })}
          confirmLabel={tDialog('yes')}
          onConfirm={() => {
            removeContact(selected.id);
            setDialog(null);
          }}
          cancelLabel={tDialog('no')}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog === 'about' && <AboutDialog windowId={windowId} title={t('about')} program={t('title')} icon={BookIcon} onClose={() => setDialog(null)} />}
    </div>
  );
};

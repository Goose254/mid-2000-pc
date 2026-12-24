import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './mail.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { getBaseName, useFsStore } from '@/common/fs';
import { useAppsStore } from '@/common/stores/appsStore';
import { Contact, isAddress, removeContact, saveContact, useContactsStore } from '@/common/stores/contactsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { escapeHtml } from '@/common/utils/escapeHtml';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { Input } from '@/components/atoms/Input/Input';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { Textarea } from '@/components/atoms/Textarea/Textarea';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { usePrinting } from '@/components/organisms/Printing/usePrinting';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import BookIcon from '@/assets/icons/address-book.svg';
import { FOLDER_ICONS } from '@/apps/Explorer/model';
import FindIcon from '@/assets/toolbars/contacts-find.png';
import PrintIcon from '@/assets/toolbars/contacts-print.png';
import CardIcon from '@/assets/toolbars/contacts-new.png';
import ContactIcon from '@/assets/icons/contact.png';
import DeleteIcon from '@/assets/toolbars/contacts-delete.png';
import MailIcon from '@/assets/toolbars/contacts-action.png';
import PropertiesIcon from '@/assets/toolbars/contacts-properties.png';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import { readCsv, writeCsv } from '../contactsCsv';
import type { MailLaunchArgs } from '../main';
import { ToolButton } from './ToolButton';

const EMPTY = { name: '', address: '', homePhone: '', workPhone: '', notes: '' };

const COLUMNS = ['name', 'address', 'workPhone', 'homePhone'] as const;
type Column = (typeof COLUMNS)[number];
/** « Grandes icônes », « Petites icônes », « Liste » et « Détails ». */
const VIEWS = ['large', 'small', 'list', 'details'] as const;

/** Carnet d'adresses de Windows (`wab.exe`). */
export const AddressBookMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Mail', { keyPrefix: 'book' });
  const { t: tCommon } = useTranslation();
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const contacts = useContactsStore((state) => state.settings.contacts);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [edited, setEdited] = useState<Contact | null>(null);
  const [dialog, setDialog] = useState<'delete' | 'about' | 'import' | 'export' | null>(null);
  const [sort, setSort] = useState<{ column: Column; isDescending: boolean }>({ column: 'name', isDescending: false });
  const [view, setView] = useState<(typeof VIEWS)[number]>('details');
  const [bars, setBars] = useState({ toolbar: true, statusBar: true });
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Les contacts sont tous à l'identité principale : aucun n'est partagé.
  const [isShared, setIsShared] = useState(false);
  const [showsFolders, setShowsFolders] = useState(true);
  const filterRef = useRef<HTMLLabelElement>(null);
  const focusFilter = () => filterRef.current?.querySelector('input')?.focus();

  const listed = (isShared ? [] : contacts).filter(({ name }) => name.toLowerCase().includes(filter.toLowerCase())).sort((a, b) => (a[sort.column] ?? '').localeCompare(b[sort.column] ?? '') * (sort.isDescending ? -1 : 1));
  const selected = listed.find(({ id }) => id === selectedId);
  const create = () => setEdited({ id: `${Date.now()}`, ...EMPTY });
  const write = () => selected && useAppsStore.getState().launchApp('msimn.exe', { to: selected.name } satisfies MailLaunchArgs);
  const copy = () =>
    selected && void navigator.clipboard.writeText([selected.name, selected.address, selected.workPhone, selected.homePhone].filter(Boolean).join('\r\n')).catch(() => undefined);
  const sortBy = (column: Column) => setSort({ column, isDescending: sort.column === column && !sort.isDescending });
  /** Le contact choisi, ou tout le carnet. */
  const printing = usePrinting({
    windowId,
    name: t('title'),
    getHtml: () =>
      (selected ? [selected] : listed)
        .map((contact) => {
          const lines = (['address', 'homePhone', 'workPhone', 'notes'] as const).filter((key) => contact[key]).map((key) => `${t(key)} ${contact[key]}`);
          return `<p><b>${escapeHtml(contact.name)}</b>\n${escapeHtml(lines.join('\n'))}\n\n</p>`;
        })
        .join(''),
  });

  const importFrom = (path: string) => {
    setDialog(null);
    const known = new Set(contacts.map(({ address }) => address.toLowerCase()).filter(Boolean));
    const added = readCsv(useFsStore.getState().readFile(path)).filter(({ address }) => address === '' || !known.has(address.toLowerCase()));
    added.forEach((contact, index) => saveContact({ ...contact, id: `${Date.now()}-${index}` }));
    setNotice(t('imported', { count: added.length, file: getBaseName(path) }));
  };
  const exportTo = (path: string) => {
    setDialog(null);
    const headers = [t('column.name'), t('column.address'), t('column.homePhone'), t('column.workPhone'), t('notes').replace(/\s*:$/, '')];
    useFsStore.getState().writeFile(path, writeCsv(contacts, headers));
    tried('carnet-adresses-export');
    setNotice(t('exported', { count: contacts.length, file: getBaseName(path) }));
  };
  const askDelete = () => selected && setDialog('delete');
  useWindowKeys(windowId, { Delete: askDelete, 'Ctrl+N': create, 'Ctrl+F': focusFilter, 'Ctrl+P': printing.print, 'Ctrl+C': copy, 'Alt+Enter': () => selected && setEdited(selected), F1: () => openHelp('mail') }, !edited && !dialog && !notice);

  const title = `${t('title')} - ${t('mainIdentity')}`;
  useEffect(() => useWindowsStore.getState().updateWindow(windowId, { title }), [windowId, title]);

  const field = (key: keyof typeof EMPTY, isFocused = false) =>
    edited && (
      <label className={styles.contactField}>
        {t(key)}
        <Input value={edited[key] ?? ''} autoFocus={isFocused} onChange={({ target }) => setEdited({ ...edited, [key]: target.value })} />
      </label>
    );

  const bar = (name: keyof typeof bars) => ({ label: t(name), mark: bars[name] && ('check' as const), onClick: () => setBars({ ...bars, [name]: !bars[name] }) });
  const openMenu = (event: React.MouseEvent) => {
    event.preventDefault();
    setMenu({ x: event.clientX, y: event.clientY });
  };

  return (
    <div className={styles.window}>
      {printing.view}
      <MenuBar
        menus={[
          {
            label: t('file'),
            items: [
              { label: t('newContact'), info: 'Ctrl+N', onClick: create },
              { label: t('properties'), disabled: !selected, onClick: () => selected && setEdited(selected) },
              { label: t('delete'), disabled: !selected, onClick: askDelete },
              null,
              { label: t('import'), onClick: () => setDialog('import') },
              { label: t('export'), disabled: contacts.length === 0, onClick: () => setDialog('export') },
              null,
              { label: t('printMenu'), info: 'Ctrl+P', disabled: listed.length === 0, onClick: printing.print },
              null,
              { label: t('exit'), onClick: () => useWindowsStore.getState().closeWindow(windowId) },
            ],
          },
          {
            label: t('edit'),
            items: [{ label: t('copy'), info: 'Ctrl+C', disabled: !selected, onClick: copy }, null, { label: t('find'), info: 'Ctrl+F', onClick: focusFilter }],
          },
          { label: t('view'), items: [
              bar('toolbar'),
              bar('statusBar'),
              { label: t('folders'), mark: showsFolders && 'check', onClick: () => setShowsFolders(!showsFolders) },
              null,
              ...VIEWS.map((id) => ({ label: t(`views.${id}`), mark: view === id && ('bullet' as const), onClick: () => setView(id) })),
              null,
              {
                label: t('sortBy'),
                items: [
                  ...COLUMNS.map((column) => ({ label: t(`column.${column}`), mark: sort.column === column && ('bullet' as const), onClick: () => setSort({ ...sort, column }) })),
                  null,
                  { label: t('ascending'), mark: !sort.isDescending && 'bullet', onClick: () => setSort({ ...sort, isDescending: false }) },
                  { label: t('descending'), mark: sort.isDescending && 'bullet', onClick: () => setSort({ ...sort, isDescending: true }) },
                ],
              },
            ] },
          { label: t('tools'), items: [{ label: t('sendMail'), disabled: !selected, onClick: write }] },
          { label: tCommon('helpMenu'), items: [{ label: t('helpTopics'), info: 'F1', onClick: () => openHelp('mail') }, null, { label: t('about'), onClick: () => setDialog('about') }] },
        ]}
      />
      {bars.toolbar && <div className={styles.bookToolbar} role="toolbar">
        <ToolButton icon={CardIcon} label={t('new')} onClick={create} />
        <ToolButton icon={PropertiesIcon} label={t('properties')} disabled={!selected} onClick={() => selected && setEdited(selected)} />
        <ToolButton icon={DeleteIcon} label={t('delete')} disabled={!selected} onClick={askDelete} />
        <ToolButton icon={FindIcon} label={t('findPeople')} onClick={focusFilter} />
        <ToolButton icon={PrintIcon} label={t('print')} disabled={listed.length === 0} onClick={printing.print} />
        <ToolButton icon={MailIcon} label={t('write')} disabled={!selected} onClick={write} />
      </div>}
      <div className={styles.bookPanes}>
        {showsFolders && (
          <ul className={`${styles.folders} ${styles.bookFolders}`} role="tree">
            <ul role="group">
              <li role="treeitem" aria-selected={isShared}>
                <button type="button" onClick={() => setIsShared(true)}>
                  <img src={BookIcon} alt="" />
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
          <div
            className={styles.list}
            tabIndex={0}
            onContextMenu={openMenu}
            onMouseDown={(event) => event.target === event.currentTarget && setSelectedId(null)}
          >
        {view !== 'details' && (
          <ul className={styles.contactIcons} data-view={view} role="listbox" aria-label={t('identity')}>
            {listed.map((contact) => (
              <li key={contact.id} role="option" aria-selected={contact.id === selectedId} onMouseDown={() => setSelectedId(contact.id)} onDoubleClick={() => setEdited(contact)}>
                <img src={ContactIcon} alt="" />
                <span>{contact.name}</span>
              </li>
            ))}
          </ul>
        )}
        {view === 'details' && <table>
          <thead>
            <tr>
              {COLUMNS.map((column) => (
                <th key={column} aria-sort={sort.column === column ? (sort.isDescending ? 'descending' : 'ascending') : undefined} onClick={() => sortBy(column)}>
                  {t(`column.${column}`)}
                </th>
              ))}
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
        </table>}
          </div>
        </div>
      </div>
      {bars.statusBar && (
        <WindowStatusBar>
          <StatusBarItem>{t('count', { count: listed.length })}</StatusBarItem>
        </WindowStatusBar>
      )}
      {printing.dialogs}
      {menu && (
        <ContextMenu {...menu} onClose={() => setMenu(null)}>
          <MenuItem label={t('newContact')} onClick={create} />
          <MenuSeparator />
          <MenuItem label={t('sendMail')} disabled={!selected} onClick={write} />
          <MenuSeparator />
          <MenuItem label={t('copy')} disabled={!selected} onClick={copy} />
          <MenuItem label={t('delete')} disabled={!selected} onClick={askDelete} />
          <MenuSeparator />
          <MenuItem label={t('properties')} disabled={!selected} primary onClick={() => selected && setEdited(selected)} />
        </ContextMenu>
      )}
      {(dialog === 'import' || dialog === 'export') && (
        <FileDialog
          windowId={windowId}
          mode={dialog === 'import' ? 'open' : 'save'}
          initialName={dialog === 'export' ? 'contacts.csv' : ''}
          filters={[{ label: t('csv'), extensions: ['csv', 'txt'] }]}
          onSelect={dialog === 'import' ? importFrom : exportTo}
          onClose={() => setDialog(null)}
        />
      )}
      {notice && <MessageBox windowId={windowId} title={t('title')} icon="info" message={notice} confirmLabel={tDialog('ok')} onConfirm={() => setNotice(null)} />}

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

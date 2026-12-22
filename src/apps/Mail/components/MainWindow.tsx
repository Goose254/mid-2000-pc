import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './mail.module.scss';

import { RECYCLE_ICONS } from '@/apps/Explorer/model';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import { playSound } from '@/common/sound/playSound';
import { useContactsStore } from '@/common/stores/contactsStore';
import { isOnline } from '@/common/stores/networkStore';
import { useTaskbarStore } from '@/common/stores/taskbarStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { Input } from '@/components/atoms/Input/Input';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { PaneHeader } from '@/components/atoms/PaneHeader/PaneHeader';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { TrayIcon } from '@/components/organisms/Taskbar/TrayIcon';
import AddressesIcon from '@/assets/icons/mail-addresses.svg';
import AttachmentIcon from '@/assets/icons/mail-attachment.svg';
import ContactIcon from '@/assets/icons/contact.svg';
import DeleteIcon from '@/assets/icons/mail-delete.svg';
import DraftsIcon from '@/assets/icons/mail-drafts.svg';
import FindIcon from '@/assets/icons/mail-find.svg';
import FlagIcon from '@/assets/icons/mail-flag.svg';
import ForwardIcon from '@/assets/icons/mail-forward.svg';
import InboxIcon from '@/assets/icons/mail-inbox.svg';
import LocalIcon from '@/assets/icons/mail-local.svg';
import NewIcon from '@/assets/icons/mail-new.svg';
import AddressBookIcon from '@/assets/program-icons/wab.exe_14_IDI_ICON_ABOOK-7.png';
import LettersArt from '@/assets/icons/oe-letters.svg';
import PenArt from '@/assets/icons/oe-pen.svg';
import OnlineIcon from '@/assets/icons/tray-network.svg';
import OutboxIcon from '@/assets/icons/mail-outbox.svg';
import OutlookIcon from '@/assets/program-icons/msoeres.dll_14_52-6.png';
import OutlookSmallIcon from '@/assets/program-icons/msoeres.dll_14_52-8.png';
import ReadIcon from '@/assets/icons/mail-read.svg';
import ReplyAllIcon from '@/assets/icons/mail-reply-all.svg';
import ReplyIcon from '@/assets/icons/mail-reply.svg';
import SendReceiveIcon from '@/assets/icons/mail-sendreceive.svg';
import SentIcon from '@/assets/icons/mail-sent.svg';
import UnreadIcon from '@/assets/icons/mail-unread.svg';
import { answer, ReplyKind } from '../actions';
import {
  deleteMessages, FOLDERS, formatMailDate, MailFolder, Message, seedMailbox, sendAndReceive, updateMessages, useMailStore,
} from '../mailStore';
import { openMail, readMail } from '../openMail';
import { MessageView } from './MessageView';
import { addSender, openAddressBook } from '../addresses';
import { ToolButton } from './ToolButton';

const FOLDER_ICONS: Record<MailFolder, string> = { inbox: InboxIcon, outbox: OutboxIcon, sent: SentIcon, deleted: RECYCLE_ICONS[16], drafts: DraftsIcon };
/** Relève automatique du courrier tant que le programme est ouvert. */
const CHECK_MS = 30_000;
/** Un message affiché est lu au bout d'un instant. */
const READ_MS = 1500;
type SortKey = 'who' | 'subject' | 'time';

/** Outlook Express 6 : dossiers, contacts, liste des messages et aperçu. */
export const MailMainWindow: React.FC<{ windowId: string; pid: string }> = ({ windowId, pid }) => {
  const { t } = useTranslation('Mail');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { t: tCommon } = useTranslation();
  const messages = useMailStore((state) => state.settings.messages);
  const contacts = useContactsStore((state) => state.settings.contacts);
  const [folder, setFolder] = useState<MailFolder | 'home'>('home');
  const [selected, setSelected] = useState<string[]>([]);
  const [sort, setSort] = useState<{ key: SortKey; isAscending: boolean }>({ key: 'time', isAscending: false });
  const [showsTip, setShowsTip] = useState(true);
  const [panes, setPanes] = useState({ folders: true, contacts: true, preview: true });
  const [query, setQuery] = useState('');
  const [work, setWork] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [dialog, setDialog] = useState<'about' | 'find' | 'offline' | 'empty' | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);

  useEffect(seedMailbox, []);

  const checkMail = useCallback(
    (isManual: boolean) => {
      if (!isOnline()) {
        if (isManual) setDialog('offline');
        return;
      }
      const finish = () => {
        const { received } = sendAndReceive();
        setWork(null);
        setStatus(received > 0 ? t('status.received', { count: received }) : t('status.none'));
        if (received === 0) return;
        playSound('balloon');
        useTaskbarStore.getState().addToolIcon(
          pid,
          <TrayIcon id="mail" icon={UnreadIcon} title={t('status.received', { count: received })} onOpen={() => useWindowsStore.getState().restoreWindow(windowId)} />
        );
      };
      if (!isManual) {
        const { messages: all, coming } = useMailStore.getState().settings;
        if (coming.length > 0 || all.some((message) => message.folder === 'outbox')) finish();
        return;
      }
      setWork(t('status.working'));
      window.setTimeout(finish, 1200);
    },
    [pid, windowId, t]
  );

  useEffect(() => {
    const send = () => checkMail(true);
    const timer = window.setInterval(() => checkMail(false), CHECK_MS);
    window.addEventListener('mid2000:sendmail', send);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('mid2000:sendmail', send);
      useTaskbarStore.getState().removeToolIcon(pid);
    };
  }, [checkMail, pid]);

  const unread = messages.filter((message) => message.folder === 'inbox' && !message.isRead).length;
  // L'enveloppe de la zone de notification s'en va avec le dernier message non lu.
  useEffect(() => {
    if (unread === 0) useTaskbarStore.getState().removeToolIcon(pid);
  }, [unread, pid]);

  const showsRecipient = folder === 'sent' || folder === 'outbox' || folder === 'drafts';
  const listed = useMemo(() => {
    const who = (message: Message) => (showsRecipient ? message.to : message.fromName);
    const words = query.toLowerCase();
    const found = messages.filter(
      (message) =>
        message.folder === folder && (words === '' || `${message.fromName} ${message.from} ${message.to} ${message.subject} ${message.body}`.toLowerCase().includes(words))
    );
    const compare = { who: (a: Message, b: Message) => who(a).localeCompare(who(b)), subject: (a: Message, b: Message) => a.subject.localeCompare(b.subject), time: (a: Message, b: Message) => a.time - b.time }[sort.key];
    return found.sort((a, b) => (sort.isAscending ? 1 : -1) * compare(a, b));
  }, [messages, folder, query, sort, showsRecipient]);

  const chosen = listed.filter(({ id }) => selected.includes(id));
  const current = chosen.length === 1 ? chosen[0] : null;
  const ids = chosen.map(({ id }) => id);

  const currentId = current?.id;
  useEffect(() => {
    if (!currentId || !panes.preview) return;
    const timer = window.setTimeout(() => updateMessages([currentId], { isRead: true }), READ_MS);
    return () => window.clearTimeout(timer);
  }, [currentId, panes.preview]);

  const openFolder = (next: MailFolder | 'home') => {
    setFolder(next);
    setQuery('');
    const first = messages.filter((message) => message.folder === next).sort((a, b) => b.time - a.time)[0];
    setSelected(first ? [first.id] : []);
  };
  const select = (id: string, event: React.MouseEvent) => {
    if (event.ctrlKey || event.metaKey) setSelected(ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]);
    else if (event.shiftKey && ids.length > 0) {
      const bounds = [listed.findIndex((message) => message.id === ids[0]), listed.findIndex((message) => message.id === id)].sort((a, b) => a - b);
      setSelected(listed.slice(bounds[0], bounds[1] + 1).map((message) => message.id));
    } else setSelected([id]);
  };
  const remove = () => {
    const next = listed[listed.findIndex(({ id }) => id === ids[0]) + ids.length] ?? listed.find(({ id }) => !ids.includes(id));
    deleteMessages(ids);
    setSelected(next ? [next.id] : []);
  };
  const open = (message: Message) => {
    if (message.folder === 'drafts' || message.folder === 'outbox') openMail(pid, message, message.id);
    else readMail(pid, message);
  };
  const respond = (kind: ReplyKind) => () => current && answer(pid, current, kind);
  const create = () => openMail(pid, {});
  const mark = (isRead: boolean) => () => updateMessages(ids, { isRead });
  const moveListSelection = (event: React.KeyboardEvent) => {
    const index = listed.findIndex(({ id }) => id === ids[0]);
    const target = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: listed.length - 1 }[event.key];
    if (event.key === 'Enter' && current) open(current);
    if (target === undefined || listed.length === 0) return;
    event.preventDefault();
    setSelected([listed[Math.max(0, Math.min(listed.length - 1, target))].id]);
  };

  useWindowKeys(
    windowId,
    {
      F5: () => checkMail(true),
      'Ctrl+M': () => checkMail(true),
      'Ctrl+R': respond('reply'),
      'Ctrl+F': respond('forward'),
      'Ctrl+D': remove,
      Delete: remove,
      'Ctrl+I': () => openFolder('inbox'),
      'Ctrl+Q': mark(true),
    },
    dialog === null
  );

  const messageItems = [
    { label: t('menu.open'), primary: true, disabled: !current, onClick: () => current && open(current) },
    null,
    { label: t('menu.reply'), info: 'Ctrl+R', disabled: !current, onClick: respond('reply') },
    { label: t('menu.replyAll'), disabled: !current, onClick: respond('replyAll') },
    { label: t('menu.forward'), info: 'Ctrl+F', disabled: !current, onClick: respond('forward') },
    null,
    { label: t('menu.markRead'), info: 'Ctrl+Q', disabled: chosen.every(({ isRead }) => isRead), onClick: mark(true) },
    { label: t('menu.markUnread'), disabled: !chosen.some(({ isRead }) => isRead), onClick: mark(false) },
    { label: t('menu.flag'), disabled: chosen.length === 0, mark: chosen.some(({ isFlagged }) => isFlagged) && ('check' as const), onClick: () => updateMessages(ids, { isFlagged: !chosen[0]?.isFlagged }) },
    null,
    { label: t('menu.delete'), info: 'Ctrl+D', disabled: chosen.length === 0, onClick: remove },
    null,
    { label: t('menu.addSender'), disabled: !current || showsRecipient, onClick: () => current && setStatus(t(addSender(current.fromName, current.from) ? 'status.added' : 'status.alreadyAdded')) },
  ];

  const heading = (key: SortKey, label: string) => (
    <th aria-sort={sort.key === key ? (sort.isAscending ? 'ascending' : 'descending') : undefined}>
      <button type="button" onClick={() => setSort({ key, isAscending: sort.key === key ? !sort.isAscending : key !== 'time' })}>
        {label}
        {sort.key === key && <span>{sort.isAscending ? '▲' : '▼'}</span>}
      </button>
    </th>
  );
  const folderCount = (id: MailFolder) => {
    const inFolder = messages.filter((message) => message.folder === id);
    return id === 'outbox' || id === 'drafts' ? inFolder.length : inFolder.filter(({ isRead }) => !isRead).length;
  };

  return (
    <div className={styles.window}>
      <MenuBar
        isBand
        menus={[
          {
            label: t('menu.file'),
            items: [
              { label: t('menu.newMessage'), onClick: create },
              { label: t('menu.open'), disabled: !current, onClick: () => current && open(current) },
              null,
              { label: t('menu.emptyDeleted'), disabled: !messages.some((message) => message.folder === 'deleted'), onClick: () => setDialog('empty') },
              null,
              { label: t('menu.exit'), onClick: () => useWindowsStore.getState().closeWindow(windowId) },
            ],
          },
          {
            label: t('menu.edit'),
            items: [
              { label: t('menu.selectAll'), disabled: folder === 'home', onClick: () => setSelected(listed.map(({ id }) => id)) },
              { label: t('menu.find'), disabled: folder === 'home', onClick: () => setDialog('find') },
              null,
              {
                label: t('menu.moveTo'),
                disabled: chosen.length === 0,
                items: FOLDERS.filter((id) => id !== folder && id !== 'outbox').map((id) => ({ label: t(`folder.${id}`), icon: FOLDER_ICONS[id], onClick: () => updateMessages(ids, { folder: id }) })),
              },
              { label: t('menu.delete'), info: 'Ctrl+D', disabled: chosen.length === 0, onClick: remove },
              null,
              { label: t('menu.markAllRead'), disabled: folder === 'home', onClick: () => updateMessages(listed.map(({ id }) => id), { isRead: true }) },
            ],
          },
          {
            label: t('menu.view'),
            items: [
              { label: t('folders'), mark: panes.folders && 'check', onClick: () => setPanes({ ...panes, folders: !panes.folders }) },
              { label: t('contacts'), mark: panes.contacts && 'check', onClick: () => setPanes({ ...panes, contacts: !panes.contacts }) },
              { label: t('menu.preview'), mark: panes.preview && 'check', onClick: () => setPanes({ ...panes, preview: !panes.preview }) },
            ],
          },
          {
            label: t('menu.tools'),
            items: [
              { label: t('menu.sendReceive'), info: 'Ctrl+M', onClick: () => checkMail(true) },
              null,
              { label: t('menu.addressBook'), onClick: openAddressBook },
            ],
          },
          { label: t('menu.message'), items: [{ label: t('menu.newMessage'), onClick: create }, null, ...messageItems.slice(2)] },
          { label: tCommon('helpMenu'), items: [{ label: t('menu.help'), info: 'F1', onClick: () => openHelp() }, null, { label: t('menu.about'), onClick: () => setDialog('about') }] },
        ]}
      />
      <WindowToolbar variant="gradient" className={styles.toolbar}>
        <span className="toolbar-grip" />
        <ToolButton icon={NewIcon} label={t('tool.new')} hasArrow onClick={create} />
        <MenuSeparator direction="vertical" />
        {folder !== 'home' && (
          <>
            <ToolButton icon={ReplyIcon} label={t('tool.reply')} disabled={!current} onClick={respond('reply')} />
            <ToolButton icon={ReplyAllIcon} label={t('tool.replyAll')} disabled={!current} onClick={respond('replyAll')} />
            <ToolButton icon={ForwardIcon} label={t('tool.forward')} disabled={!current} onClick={respond('forward')} />
            <MenuSeparator direction="vertical" />
            <ToolButton icon={DeleteIcon} label={t('tool.delete')} disabled={chosen.length === 0} onClick={remove} />
            <MenuSeparator direction="vertical" />
          </>
        )}
        <ToolButton icon={SendReceiveIcon} label={t('tool.sendReceive')} hasArrow onClick={() => checkMail(true)} />
        <MenuSeparator direction="vertical" />
        <ToolButton icon={AddressesIcon} label={t('tool.addresses')} onClick={openAddressBook} />
        <ToolButton icon={FindIcon} label={t('tool.find')} hasArrow onClick={() => setDialog('find')} />
      </WindowToolbar>
      <div className={styles.folderBar}>
        <img src={folder === 'home' ? OutlookSmallIcon : FOLDER_ICONS[folder]} alt="" />
        {folder === 'home' ? 'Outlook Express' : t(`folder.${folder}`)}
        {query && <small>{t('filtered', { query })}</small>}
      </div>

      <div className={styles.panes}>
        {(panes.folders || panes.contacts) && (
        <div className={styles.side}>
          {panes.folders && (
            <>
          <PaneHeader title={t('folders')} closeLabel={tDialog('close')} onClose={() => setPanes({ ...panes, folders: false })} />
          <ul className={styles.folders} role="tree">
            <li role="treeitem" aria-selected={folder === 'home'}>
              <button type="button" onClick={() => openFolder('home')}>
                <img src={OutlookSmallIcon} alt="" />
                <span>Outlook Express</span>
              </button>
              <ul role="group">
                <li role="treeitem" aria-selected={false}>
                  <button type="button" onClick={() => openFolder('home')}>
                    <img src={LocalIcon} alt="" />
                    <span>{t('localFolders')}</span>
                  </button>
                  <ul role="group">
                    {FOLDERS.map((id) => {
                      const total = folderCount(id);
                      return (
                        <li key={id} role="treeitem" aria-selected={folder === id}>
                          <button type="button" className={total > 0 ? styles.unread : ''} onClick={() => openFolder(id)}>
                            <img src={FOLDER_ICONS[id]} alt="" />
                            <span>{t(`folder.${id}`)}</span>
                            {total > 0 && <em> ({total})</em>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              </ul>
            </li>
          </ul>
            </>
          )}
          {panes.contacts && (
            <>
              <PaneHeader title={`${t('contacts')} ▾`} closeLabel={tDialog('close')} onClose={() => setPanes({ ...panes, contacts: false })} />
              <div className={styles.contacts}>
                {contacts.map(({ id, name, address }) => (
                  <button key={id} type="button" title={address} onDoubleClick={() => openMail(pid, { to: name })} onKeyDown={({ key }) => key === 'Enter' && openMail(pid, { to: name })}>
                    <img src={ContactIcon} alt="" />
                    {name}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        )}

        {folder === 'home' ? (
          <div className={styles.home}>
            <h1>
              <strong>Outlook</strong>
              <em>Express</em>
            </h1>
            <div className={styles.homeBar}>
              <button type="button" onClick={() => setDialog('find')}>{t('home.find')}</button>
            </div>
            <div className={styles.homeBody}>
              <div>
                <section style={{ backgroundImage: `url("${LettersArt}")` }}>
                  <h2>{t('home.mail')}</h2>
                  <p>
                    <img src={UnreadIcon} alt="" />
                    {unread > 0 ? (
                      <button type="button" className={styles.unread} onClick={() => openFolder('inbox')}>
                        {t('home.unread', { count: unread })}
                      </button>
                    ) : (
                      t('home.none')
                    )}
                  </p>
                  <button type="button" onClick={create}>{t('home.create')}</button>
                  <button type="button" onClick={() => openFolder('inbox')}>{t('home.read')}</button>
                </section>
                <section style={{ backgroundImage: `url("${PenArt}")` }}>
                  <h2>{t('contacts')}</h2>
                  <p>
                    <img src={AddressBookIcon} alt="" />
                    <button type="button" onClick={openAddressBook}>{t('home.addressBook')}</button>
                  </p>
                </section>
              </div>
              {showsTip && (
                <aside>
                  <h2>
                    {t('home.tip')}
                    <button type="button" aria-label={tDialog('close')} onClick={() => setShowsTip(false)}>
                      ✕
                    </button>
                  </h2>
                  <p>{t('home.tipText')}</p>
                </aside>
              )}
            </div>
          </div>
        ) : (
          <div className={styles.main}>
            <div className={styles.list} tabIndex={0} onKeyDown={moveListSelection}>
              <table>
                <colgroup>
                  <col style={{ width: 18 }} />
                  <col style={{ width: 20 }} />
                  <col style={{ width: 20 }} />
                  <col style={{ width: '28%' }} />
                  <col />
                  <col style={{ width: 130 }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>!</th>
                    <th>
                      <img src={AttachmentIcon} alt={t('attached')} />
                    </th>
                    <th>
                      <img src={FlagIcon} alt={t('menu.flag')} />
                    </th>
                    {heading('who', t(showsRecipient ? 'column.to' : 'column.from'))}
                    {heading('subject', t('column.subject'))}
                    {heading('time', t(showsRecipient ? 'column.sent' : 'column.received'))}
                  </tr>
                </thead>
                <tbody>
                  {listed.map((message) => (
                    <tr
                      key={message.id}
                      aria-selected={selected.includes(message.id)}
                      className={message.isRead ? '' : styles.unread}
                      onMouseDown={(event) => (event.button === 0 || !ids.includes(message.id)) && select(message.id, event)}
                      onDoubleClick={() => open(message)}
                      onContextMenu={(event) => {
                        event.preventDefault();
                        setMenu({ x: event.clientX, y: event.clientY });
                      }}
                    >
                      <td>{message.isUrgent && <b className={styles.urgent}>!</b>}</td>
                      <td>{message.attachments.length > 0 && <img src={AttachmentIcon} alt="" />}</td>
                      <td>{message.isFlagged && <img src={FlagIcon} alt="" />}</td>
                      <td>
                        <img src={message.isRead ? ReadIcon : UnreadIcon} alt="" />
                        {showsRecipient ? message.to : message.fromName}
                      </td>
                      <td>{message.subject}</td>
                      <td>{formatMailDate(message.time)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {listed.length === 0 && <p className={styles.empty}>{t('noItems')}</p>}
            </div>
            {panes.preview && <div className={styles.preview}>{current ? <MessageView windowId={windowId} message={current} /> : <p className={styles.empty}>{t('nothingSelected')}</p>}</div>}
          </div>
        )}
      </div>
      <WindowStatusBar>
        <StatusBarItem>
          {folder === 'home' ? '' : t('status.count', { count: listed.length, unread: listed.filter(({ isRead }) => !isRead).length })}
        </StatusBarItem>
        <StatusBarItem className={styles.connection}>
          <img src={OnlineIcon} alt="" />
          {t(isOnline() ? 'status.online' : 'status.offline')}
        </StatusBarItem>
        <StatusBarItem className={styles.news}>
          <img src={OutlookSmallIcon} alt="" />
          {work || status || t('status.none')}
        </StatusBarItem>
      </WindowStatusBar>

      {menu && (
        <ContextMenu {...menu} onClose={() => setMenu(null)}>
          {messageItems.map((item, index) => (item ? <MenuItem key={index} {...item} info={undefined} /> : <MenuSeparator key={index} />))}
        </ContextMenu>
      )}
      {dialog === 'find' && (
        <FormDialog windowId={windowId} title={t('findTitle')} onSubmit={() => {
          setQuery(query.trim());
          if (folder === 'home') openFolder('inbox');
        }} onClose={() => setDialog(null)}>
          <label className={styles.findField}>
            {t('findWhat')}
            <Input value={query} autoFocus onChange={({ target }) => setQuery(target.value)} />
          </label>
        </FormDialog>
      )}
      {dialog === 'offline' && (
        <MessageBox windowId={windowId} title="Outlook Express" icon="error" message={t('offlineError')} confirmLabel={tDialog('ok')} onConfirm={() => setDialog(null)} />
      )}
      {dialog === 'empty' && (
        <MessageBox
          windowId={windowId}
          title="Outlook Express"
          icon="warning"
          message={t('confirmEmpty')}
          confirmLabel={tDialog('yes')}
          onConfirm={() => {
            deleteMessages(messages.filter((message) => message.folder === 'deleted').map(({ id }) => id));
            setDialog(null);
          }}
          cancelLabel={tDialog('no')}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog === 'about' && <AboutDialog windowId={windowId} title={t('menu.about')} program="Outlook Express 6" icon={OutlookIcon} onClose={() => setDialog(null)} />}
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './dialer.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { openPath } from '@/apps/openPath';
import { useAppsStore } from '@/common/stores/appsStore';
import { useContactsStore } from '@/common/stores/contactsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import DetailStrip from '@/assets/phone-dialer/details.png';
import DialerIcon from '@/assets/phone-dialer/dialer.png';
import ToolStrip from '@/assets/phone-dialer/toolbar.png';
import TreeStrip from '@/assets/phone-dialer/tree.png';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { StripIcon } from '@/components/atoms/StripIcon/StripIcon';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { MenuBar, type MenuEntry } from '@/components/molecules/MenuBar/MenuBar';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { MenuButton } from '@/components/molecules/PopupMenu/MenuButton';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, PageLink } from '@/components/organisms/DialogPage/DialogPage';
import { DetailsList } from '@/components/organisms/DialogPage/lists';
import { ensureLog, LOG_PATH } from '../callLog';
import { isCallActive, useCallStore } from '../callStore';
import { useDialerStore, type Entry, type SpeedDialEntry } from '../settings';
import { callWindowId, showCall } from '../showCall';
import { DialDialog } from './DialDialog';
import { AddServerDialog, AddUserDialog } from './DirectoryDialogs';
import { DirectoryTree, type TreeNode } from './DirectoryTree';
import { OptionsDialog } from './OptionsDialog';
import { Page, PageButton } from './Page';
import { MoreEntriesDialog, SpeedDialEntryDialog, SpeedDialListDialog } from './SpeedDialDialogs';

/** Places dans la bande des annuaires, et dans celle des coordonnées. */
const TREE_ICONS = { folder: 1, network: 2, internet: 3, server: 5, user: 6, speedDial: 8, conferences: 9, phone: 12, computer: 13 };
const DETAIL_ICONS = { phone: 2, email: 7 };
const TOOL_ICONS = { dial: 0, redial: 1, speedDial: 2, newConference: 3, join: 4, leave: 5 };
/** Au-delà, le menu renvoie à la boîte « Autres entrées ». */
const MENU_ENTRIES = 9;
/** Le temps que l'annuaire Internet ne réponde pas. */
const SERVER_TIMEOUT_MS = 3000;

type Open =
  | { kind: 'dial'; address?: string }
  | { kind: 'entry'; entry: Partial<SpeedDialEntry> }
  | { kind: 'speedDialList' | 'moreEntries' | 'addUser' | 'addServer' | 'options' | 'about' | 'quit' | 'removeServer' };

/** Fenêtre principale du Numéroteur téléphonique. */
export const DialerMainWindow: React.FC<{ windowId: string; pid: string }> = ({ windowId, pid }) => {
  const { t } = useTranslation('PhoneDialer');
  const { settings, change } = useDialerStore();
  const contacts = useContactsStore((state) => state.settings.contacts);
  const { call, dial: startCall } = useCallStore();
  const hasCallWindow = useWindowsStore((state) => state.windows.some(({ id }) => id === callWindowId(pid)));
  const isMinimized = useWindowsStore((state) => state.windows.find(({ id }) => id === windowId)?.isMinimized ?? false);
  const [selected, setSelected] = useState('speedDial');
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [asked, setAsked] = useState<{ server: string; hasFailed: boolean } | null>(null);
  const [treeWidth, setTreeWidth] = useState(200);
  const [asksAgain, setAsksAgain] = useState(true);
  const paneRef = useRef<HTMLDivElement>(null);

  const users = contacts.filter(({ id }) => settings.users.includes(id));
  const user = users.find(({ id }) => selected === `user:${id}`);
  const server = settings.servers.find((name) => selected === `server:${name}`);
  const entry = settings.speedDial.find(({ id }) => id === chosen && selected === 'speedDial');
  const userEntry: Entry | null = user ? { name: user.name, address: user.homePhone || user.workPhone || '', kind: 'phone' } : null;
  const target: Entry | null = entry ?? (userEntry?.address ? userEntry : null);

  /** Suite à donner une fois le programme quitté : l'arrêt de Windows attend la réponse. */
  const proceedRef = useRef<(() => void) | null>(null);
  const dismiss = () => {
    proceedRef.current = null;
    setOpen(null);
  };
  const dial = (to: Entry) => {
    dismiss();
    startCall(to);
    showCall(pid);
  };
  const hide = () => useWindowsStore.getState().closeWindow(windowId);
  const kill = () => {
    const proceed = proceedRef.current;
    useAppsStore.getState().killInstance(pid);
    proceed?.();
  };
  const quit = () => {
    if (settings.confirmsExit || isCallActive(useCallStore.getState().call)) setOpen({ kind: 'quit' });
    else kill();
  };
  const quitRef = useRef(quit);
  quitRef.current = quit;

  // Fermer la fenêtre, c'est quitter ; la masquer la referme sans passer par ici.
  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, {
      beforeClose: (proceed) => {
        proceedRef.current = proceed;
        quitRef.current();
        return false;
      },
    });
  }, [windowId]);

  useEffect(() => {
    if (isMinimized && settings.hidesMinimized) useWindowsStore.getState().closeWindow(windowId);
  }, [isMinimized, settings.hidesMinimized, windowId]);

  // Un annuaire est interrogé quand on le choisit.
  useEffect(() => {
    setAsked(server ? { server, hasFailed: false } : null);
  }, [server]);
  const isAsking = asked !== null && !asked.hasFailed;
  useEffect(() => {
    if (!isAsking) return;
    const timer = setTimeout(() => setAsked((current) => current && { ...current, hasFailed: true }), SERVER_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [isAsking]);

  const removeEntry = () => {
    if (entry) change({ speedDial: settings.speedDial.filter(({ id }) => id !== entry.id) });
    else if (user) {
      change({ users: settings.users.filter((id) => id !== user.id) });
      setSelected('network');
    } else if (server) setOpen({ kind: 'removeServer' });
  };
  const canRemove = Boolean(entry ?? user ?? server);
  const refresh = () => server && setAsked({ server, hasFailed: false });
  useWindowKeys(windowId, { Delete: () => canRemove && removeEntry(), F5: refresh }, open === null);

  const nodes: TreeNode[] = [
    {
      id: 'directories',
      label: t('tree.directories'),
      icon: TREE_ICONS.folder,
      children: [
        { id: 'internet', label: t('tree.internet'), icon: TREE_ICONS.internet, children: settings.servers.map((name) => ({ id: `server:${name}`, label: name, icon: TREE_ICONS.server })) },
        { id: 'network', label: t('tree.network'), icon: TREE_ICONS.network, children: users.map(({ id, name }) => ({ id: `user:${id}`, label: name, icon: TREE_ICONS.user })) },
      ],
    },
    { id: 'speedDial', label: t('tree.speedDial'), icon: TREE_ICONS.speedDial },
    { id: 'conferences', label: t('tree.conferences'), icon: TREE_ICONS.conferences },
  ];

  const keep = () => setOpen({ kind: 'entry', entry: target ? { name: target.name, address: target.address, kind: target.kind } : {} });
  const shown = settings.speedDial.slice(0, MENU_ENTRIES);
  const speedDialItems: (MenuEntry | null)[] = [
    ...(shown.length > 0 ? shown.map((item) => ({ label: item.name, onClick: () => dial(item) })) : [{ label: t('emptyList'), disabled: true }]),
    null,
    ...(settings.speedDial.length > MENU_ENTRIES ? [{ label: t('menu.more'), onClick: () => setOpen({ kind: 'moreEntries' }) }] : []),
    { label: t('menu.editSpeedDial'), onClick: () => setOpen({ kind: 'speedDialList' }) },
  ];
  const redialItems: MenuEntry[] =
    settings.redial.length > 0 ? settings.redial.map((item) => ({ label: item.name === item.address ? item.name : `${item.name} (${item.address})`, onClick: () => dial(item) })) : [{ label: t('emptyList'), disabled: true }];

  const off = (key: string): MenuEntry => ({ label: t(`menu.${key}`), disabled: true });
  const toggle = (key: string, setting: 'showsToolbar' | 'showsLabels' | 'showsStatusBar' | 'hidesMinimized' | 'callOnTop' | 'callCloses', disabled = false): MenuEntry => ({
    label: t(`menu.${key}`),
    mark: settings[setting] && 'check',
    disabled,
    onClick: () => change({ [setting]: !settings[setting] }),
  });
  const side = (value: 'left' | 'right'): MenuEntry => ({
    label: t(`menu.${value}`),
    mark: settings.callSide === value && 'bullet',
    onClick: () => {
      change({ callSide: value });
      if (hasCallWindow) showCall(pid);
    },
  });

  const menus = [
    { label: t('menu.file'), items: [off('properties'), null, { label: t('menu.hide'), onClick: hide }, { label: t('menu.quit'), onClick: quit }] },
    {
      label: t('menu.edit'),
      items: [
        { label: t('menu.keep'), onClick: keep },
        { label: t('menu.speedDialList'), onClick: () => setOpen({ kind: 'speedDialList' }) },
        null,
        { label: t('menu.addUser'), onClick: () => setOpen({ kind: 'addUser' }) },
        { label: t('menu.addServer'), onClick: () => setOpen({ kind: 'addServer' }) },
        { label: t('menu.remove'), info: t('menu.deleteKey'), disabled: !canRemove, onClick: removeEntry },
        null,
        { label: t('menu.options'), onClick: () => setOpen({ kind: 'options' }) },
      ],
    },
    {
      label: t('menu.view'),
      items: [
        {
          label: t('menu.log'),
          onClick: () => {
            ensureLog();
            openPath(LOG_PATH);
          },
        },
        null,
        toggle('toolbar', 'showsToolbar'),
        toggle('labels', 'showsLabels', !settings.showsToolbar),
        toggle('statusBar', 'showsStatusBar'),
        toggle('hideMinimized', 'hidesMinimized'),
        null,
        off('names'),
        off('fullScreen'),
        off('videoScale'),
        null,
        { label: t('menu.refresh'), info: 'F5', disabled: !server, onClick: refresh },
      ],
    },
    {
      label: t('menu.phone'),
      items: [
        { label: t('menu.dial'), onClick: () => setOpen({ kind: 'dial', address: target?.address }) },
        { label: t('menu.redial'), items: redialItems },
        { label: t('menu.speedDial'), items: speedDialItems },
        null,
        off('newConference'),
        off('joinConference'),
        off('leaveConference'),
      ],
    },
    {
      label: t('menu.window'),
      items: [
        {
          label: t(hasCallWindow ? 'menu.hideCalls' : 'menu.showCalls'),
          disabled: !call,
          onClick: () => (hasCallWindow ? useWindowsStore.getState().closeWindow(callWindowId(pid)) : showCall(pid)),
        },
        { label: t('menu.callWindows'), items: [toggle('onTop', 'callOnTop'), toggle('autoClose', 'callCloses'), null, side('left'), side('right')] },
        null,
        off('windows'),
      ],
    },
    { label: '?', items: [{ label: t('menu.help'), onClick: () => openHelp() }, null, { label: t('menu.about'), onClick: () => setOpen({ kind: 'about' }) }] },
  ];

  const popup = (items: (MenuEntry | null)[]) => (
    <FloatingMenu>
      {items.map((item, index) => (item ? <MenuItem key={index} label={item.label} disabled={item.disabled} onClick={item.onClick} /> : <MenuSeparator key={index} />))}
    </FloatingMenu>
  );
  const face = (tool: keyof typeof TOOL_ICONS) => (
    <>
      <StripIcon strip={ToolStrip} index={TOOL_ICONS[tool]} height={15} />
      {settings.showsLabels && <span>{t(`tool.${tool}`)}</span>}
    </>
  );
  const toolMenu = (tool: 'redial' | 'speedDial', items: (MenuEntry | null)[]) => (
    <MenuButton
      className={styles.tool}
      openClassName={styles.pressed}
      title={t(`tip.${tool}`)}
      aria-label={t(`tip.${tool}`)}
      face={
        <>
          {face(tool)}
          <i className={styles.arrow} />
        </>
      }
      menu={popup(items)}
    />
  );

  const contextItems = (): (MenuEntry | null)[] => {
    const call: MenuEntry = { label: t('menu.call'), disabled: !target, onClick: () => target && dial(target) };
    const remove: MenuEntry = { label: t('menu.remove'), onClick: removeEntry };
    if (user) return [call, null, { label: t('menu.keep'), onClick: keep }, null, { label: t('menu.addUser'), onClick: () => setOpen({ kind: 'addUser' }) }, remove];
    if (selected === 'network') return [{ label: t('menu.addUser'), onClick: () => setOpen({ kind: 'addUser' }) }];
    if (server) return [{ label: t('menu.addServer'), onClick: () => setOpen({ kind: 'addServer' }) }, remove, null, off('joinConference'), off('newConference'), null, { label: t('menu.refresh'), onClick: refresh }];
    if (selected === 'internet') return [{ label: t('menu.addServer'), onClick: () => setOpen({ kind: 'addServer' }) }];
    if (selected === 'speedDial') {
      const list = [
        { label: t('menu.newSpeedDial'), onClick: () => setOpen({ kind: 'entry', entry: {} }) },
        null,
        { label: t('menu.editSpeedDial'), onClick: () => setOpen({ kind: 'speedDialList' }) },
      ];
      return entry ? [call, null, ...list, remove] : list;
    }
    return [];
  };
  const openMenu = (event: React.MouseEvent) => {
    event.preventDefault();
    setMenu({ x: event.clientX, y: event.clientY });
  };

  const detail = (icon: number, label: string, value: string, onClick: () => void) => (
    <div className={styles.detail}>
      <StripIcon strip={DetailStrip} index={icon} width={24} height={24} />
      <div>
        <div>{label}</div>
        <PageLink onClick={onClick}>{value}</PageLink>
      </div>
    </div>
  );

  const pane = () => {
    if (user) {
      const phones = (['homePhone', 'workPhone'] as const).filter((key) => user[key]);
      return (
        <div className={styles.details}>
          <h2>{user.name}</h2>
          {phones.map((key) => (
            <React.Fragment key={key}>{detail(DETAIL_ICONS.phone, t(`detail.${key}`), user[key]!, () => dial({ name: user.name, address: user[key]!, kind: 'phone' }))}</React.Fragment>
          ))}
          {user.address && detail(DETAIL_ICONS.email, t('detail.email'), user.address, () => void useAppsStore.getState().launchApp('msimn.exe', { to: user.address }))}
        </div>
      );
    }
    if (selected === 'speedDial' && settings.speedDial.length > 0) {
      return (
        <DetailsList
          label={t('tree.speedDial')}
          columns={[{ label: t('column.name'), width: 170 }, { label: t('column.address') }]}
          rows={settings.speedDial.map(({ id, name, address, kind }) => ({
            id,
            cells: [
              <span key="name" className={styles.cell}>
                <StripIcon strip={TreeStrip} index={kind === 'phone' ? TREE_ICONS.phone : TREE_ICONS.computer} />
                {name}
              </span>,
              address,
            ],
          }))}
          selected={entry?.id ?? null}
          onSelect={setChosen}
          onOpen={() => entry && dial(entry)}
        />
      );
    }
    if (selected === 'network' && users.length > 0) {
      return (
        <DetailsList
          label={t('tree.network')}
          columns={[{ label: t('column.name'), width: 170 }, { label: t('column.phone') }]}
          rows={users.map(({ id, name, homePhone, workPhone }) => ({ id, cells: [name, homePhone || workPhone || ''] }))}
          selected={chosen}
          onSelect={setChosen}
          onOpen={(id) => setSelected(`user:${id}`)}
        />
      );
    }
    const messages: Record<string, string> = {
      directories: t('pane.directories'),
      internet: t('pane.internet'),
      network: t('pane.network'),
      speedDial: t('pane.speedDial'),
      conferences: t('pane.conferences'),
    };
    return <p>{server ? t(asked?.hasFailed ? 'pane.noServer' : 'pane.asking') : messages[selected]}</p>;
  };

  const drag = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = event.clientX - treeWidth;
    const element = event.currentTarget;
    element.setPointerCapture(event.pointerId);
    element.onpointermove = (move) => setTreeWidth(Math.max(80, Math.min(paneRef.current!.clientWidth - 120, move.clientX - start)));
    element.onpointerup = () => {
      element.onpointermove = null;
    };
  };

  return (
    <div className={styles.dialer}>
      <MenuBar menus={menus} lastToolbar={!settings.showsToolbar} />
      {settings.showsToolbar && (
        <WindowToolbar lastToolbar>
          <button type="button" className={styles.tool} title={t('tip.dial')} aria-label={t('tip.dial')} onClick={() => setOpen({ kind: 'dial', address: target?.address })}>
            {face('dial')}
          </button>
          {toolMenu('redial', redialItems)}
          {toolMenu('speedDial', speedDialItems)}
          <span className={styles.separator} />
          {(['newConference', 'join', 'leave'] as const).map((tool) => (
            <button key={tool} type="button" className={styles.tool} title={t(`tip.${tool}`)} aria-label={t(`tip.${tool}`)} disabled>
              {face(tool)}
            </button>
          ))}
        </WindowToolbar>
      )}
      <div ref={paneRef} className={styles.panes}>
        <div className={styles.side} style={{ width: treeWidth }}>
          <DirectoryTree
            nodes={nodes}
            selected={selected}
            collapsed={collapsed}
            onSelect={(id) => {
              setSelected(id);
              setChosen(null);
            }}
            onToggle={(id) => setCollapsed((list) => (list.includes(id) ? list.filter((other) => other !== id) : [...list, id]))}
            onOpen={() => target && dial(target)}
            onContextMenu={openMenu}
          />
        </div>
        <div className={styles.splitter} onPointerDown={drag} />
        <div
          className={styles.pane}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && entry && !event.defaultPrevented) dial(entry);
          }}
          onContextMenu={(event) => {
            const row = (event.target as HTMLElement).closest('tbody tr') as HTMLTableRowElement | null;
            if (selected === 'speedDial') setChosen(row ? settings.speedDial[row.sectionRowIndex].id : null);
            openMenu(event);
          }}
        >
          {pane()}
        </div>
      </div>
      {settings.showsStatusBar && (
        <WindowStatusBar>
          <StatusBarItem>{call ? `${call.name} : ${t(`state.${call.state}`)}` : t('ready')}</StatusBarItem>
        </WindowStatusBar>
      )}

      {menu && contextItems().length > 0 && (
        <ContextMenu {...menu} onClose={() => setMenu(null)}>
          {contextItems().map((item, index) => (item ? <MenuItem key={index} label={item.label} disabled={item.disabled} onClick={item.onClick} /> : <MenuSeparator key={index} />))}
        </ContextMenu>
      )}
      {open?.kind === 'dial' && <DialDialog windowId={windowId} initial={open.address} onDial={dial} onClose={dismiss} />}
      {open?.kind === 'entry' && <SpeedDialEntryDialog windowId={windowId} entry={open.entry} onClose={dismiss} />}
      {open?.kind === 'speedDialList' && <SpeedDialListDialog windowId={windowId} onClose={dismiss} />}
      {open?.kind === 'moreEntries' && <MoreEntriesDialog windowId={windowId} onDial={dial} onEdit={() => setOpen({ kind: 'speedDialList' })} onClose={dismiss} />}
      {open?.kind === 'addUser' && <AddUserDialog windowId={windowId} onClose={dismiss} />}
      {open?.kind === 'addServer' && <AddServerDialog windowId={windowId} onClose={dismiss} />}
      {open?.kind === 'options' && <OptionsDialog windowId={windowId} onClose={dismiss} />}
      {open?.kind === 'about' && <AboutDialog windowId={windowId} title={t('aboutTitle')} program={t('title')} icon={DialerIcon} onClose={dismiss} />}
      {open?.kind === 'removeServer' && (
        <MessageBox
          windowId={windowId}
          title={t('title')}
          icon="question"
          message={t('removeServer', { name: server })}
          confirmLabel={t('yes')}
          onConfirm={() => {
            change({ servers: settings.servers.filter((name) => name !== server) });
            setSelected('internet');
            dismiss();
          }}
          denyLabel={t('no')}
          onDeny={dismiss}
        />
      )}
      {open?.kind === 'quit' &&
        (isCallActive(call) ? (
          <MessageBox windowId={windowId} title={t('title')} icon="warning" message={t('quit.inCall')} confirmLabel={t('yes')} onConfirm={kill} denyLabel={t('no')} onDeny={dismiss} />
        ) : (
          <Page windowId={windowId} title={t('quit.title')} size={[333, 172]} onClose={dismiss}>
            <At box={[8, 8, 32, 32]}>
              <img src={DialerIcon} alt="" />
            </At>
            <At box={[52, 8, 276]}>{t('quit.text')}</At>
            <At box={[52, 68, 276]}>{t('quit.question')}</At>
            <At box={[52, 114, 276, 16]}>
              <Checkbox label={t('quit.never')} checked={!asksAgain} onChange={({ target: box }) => setAsksAgain(!box.checked)} />
            </At>
            <PageButton
              box={[52, 138, 75, 23]}
              label={t('yes')}
              onClick={() => {
                change({ confirmsExit: asksAgain });
                kill();
              }}
            />
            <PageButton box={[136, 138, 75, 23]} label={t('cancel')} onClick={dismiss} />
          </Page>
        ))}
    </div>
  );
};

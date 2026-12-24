import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './storage.module.scss';

import { formatBytes } from '@/apps/Explorer/model';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { Tree } from '@/apps/SystemTools/components/Tree';
import { flushFs } from '@/common/fs';
import { isRemoteSession } from '@/common/network/link';
import { currentMachine, otherMachine } from '@/common/network/machine';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarButton } from '@/components/atoms/WindowToolbarButton/WindowToolbarButton';
import { MenuBar, MenuEntry } from '@/components/molecules/MenuBar/MenuBar';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { MessageBox, MessageIcon } from '@/components/organisms/Dialog/MessageBox';
import HelpIcon from '@/assets/console/help.png';
import PropertiesIcon from '@/assets/console/properties.png';
import TreeIcon from '@/assets/console/tree.png';
import UpIcon from '@/assets/console/up.png';
import RefreshIcon from '@/assets/icons/browser-refresh.svg';
import ImportIcon from '@/assets/icons/folder-open.png';
import ExportIcon from '@/assets/icons/floppy-drive.svg';
import DeleteIcon from '@/assets/toolbars/contacts-delete.png';
import { applyChanges, Changes, deletionOf, importOf, restart } from '../changes';
import { contentBlob, download } from '../download';
import { buildTree, fileNameOf, flatten, itemsUnder, ownerOf, readInventory, StorageNode, StoredItem } from '../inventory';
import { askPersistence, Quota, readQuota } from '../quota';
import { readTransfer, recordsOf, TransferRecord, writeTransfer } from '../transfer';
import { AboutStorage } from './AboutStorage';
import { ItemContent } from './ItemContent';
import { ItemList, StorageRow } from './ItemList';
import { ItemProperties } from './ItemProperties';
import { Overview } from './Overview';
import { effectOf, itemIcon, nodeIcon, useStorageTexts } from './useStorageTexts';

/** Noms cités dans une question ; au-delà, on dit combien il en reste. */
const MAX_NAMES = 8;
/** Conséquences détaillées ; au-delà, une phrase les résume toutes. */
const MAX_EFFECTS = 5;

type OpenDialog =
  | { kind: 'about' }
  | { kind: 'properties'; item: StoredItem }
  | { kind: 'confirm'; title: string; text: string; changes: Changes }
  | { kind: 'message'; icon: MessageIcon; text: string; onClose?: () => void };

interface Command extends MenuEntry {
  icon?: string;
}

/** Gestion du stockage local (`stormgmt.msc`) : ce que le simulateur garde dans le navigateur. */
export const StorageManagerMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n, machineName, itemName, nodeName } = useStorageTexts();
  const { t: tCommon } = useTranslation();
  const [items, setItems] = useState<StoredItem[]>([]);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [nodeId, setNodeId] = useState('root');
  const [open, setOpen] = useState<string[]>(['root', currentMachine(), `${currentMachine()}/local`]);
  const [selected, setSelected] = useState<string[]>([]);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [showsTree, setShowsTree] = useState(true);
  const [showsContent, setShowsContent] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    // Le disque s'enregistre avec un léger retard.
    await flushFs();
    const [found, space] = await Promise.all([readInventory(), readQuota()]);
    setItems(found);
    setQuota(space);
  }, []);
  useEffect(() => void refresh(), [refresh]);

  const root = useMemo(() => buildTree(items), [items]);
  const nodes = useMemo(() => new Map(flatten(root).map((entry) => [entry.id, entry])), [root]);
  const node = nodes.get(nodeId) ?? root;
  const parent = [...nodes.values()].find(({ children }) => children.includes(node));

  const rows: StorageRow[] = [
    ...node.children.map((child): StorageRow => {
      const inside = itemsUnder(child);
      return {
        id: child.id,
        name: nodeName(child),
        icon: nodeIcon(child),
        key: child.kind === 'database' ? `IndexedDB : ${child.key}` : child.key,
        size: inside.reduce((sum, { size }) => sum + size, 0),
        entries: inside.length,
        node: child,
      };
    }),
    ...node.items.map((item): StorageRow => ({ id: item.id, name: itemName(item), icon: itemIcon(item), key: item.key, size: item.size, entries: item.entries, item })),
  ];
  const chosenRows = rows.filter(({ id }) => selected.includes(id));
  const chosenItem = chosenRows.length === 1 ? chosenRows[0].item : undefined;
  /** Ce que visent les commandes : les lignes choisies, à défaut le dossier ouvert. */
  const target = chosenRows.length > 0 ? chosenRows.flatMap((row) => (row.node ? itemsUnder(row.node) : [row.item!])) : itemsUnder(node);

  const close = () => setDialog(null);
  const show = (icon: MessageIcon, text: string, onClose?: () => void) => setDialog({ kind: 'message', icon, text, onClose });
  const goTo = (id: string) => {
    setNodeId(id);
    setSelected([]);
  };
  const enter = (child: StorageNode) => {
    setOpen((ids) => [...new Set([...ids, node.id])]);
    goTo(child.id);
  };
  const openRow = ({ node: child, item }: StorageRow) => {
    if (child) enter(child);
    else if (item) setDialog({ kind: 'properties', item });
  };

  const listNames = (names: string[]): string => {
    const shown = names.slice(0, MAX_NAMES).map((name) => `- ${name}`);
    const rest = names.length - shown.length;
    return [...shown, ...(rest > 0 ? [t('more', { count: rest })] : [])].join('\n');
  };

  const askDelete = (doomed: StoredItem[], isEverything = false) => {
    if (doomed.length === 0) return;
    if (isRemoteSession()) {
      show('error', t('remote'));
      return;
    }
    const effects = [...new Set(doomed.map(effectOf))];
    const [first] = doomed;
    const what = isEverything
      ? t('delete.everything', { count: doomed.length })
      : doomed.length === 1
        ? t('delete.one', { name: itemName(first), key: first.key, machine: machineName(first.machine) })
        : `${t('delete.many', { count: doomed.length })}\n${listNames(doomed.map((item) => t('named', { name: itemName(item), machine: machineName(item.machine) })))}`;
    const why = effects.length > MAX_EFFECTS ? t('effect.several') : effects.map((effect) => t(`effect.${effect}`)).join('\n');
    setDialog({ kind: 'confirm', title: t(isEverything ? 'delete.everythingTitle' : 'delete.title'), text: [what, why, t('restart')].join('\n\n'), changes: deletionOf(doomed, items) });
  };

  const apply = (changes: Changes) => {
    close();
    // Un document modifié est d'abord enregistré ; « Annuler » arrête tout.
    useWindowsStore.getState().confirmCloseAll(() => {
      setIsBusy(true);
      void applyChanges(changes)
        .catch(() => 'failed' as const)
        .then((outcome) => {
          if (outcome === 'done') return;
          setIsBusy(false);
          if (outcome === 'inUse') show('error', t('inUse', { name: machineName(otherMachine()) }));
          else show('error', t('failed'), () => restart());
        });
    });
  };

  const records = recordsOf(target);
  const loneContent = chosenItem?.kind === 'content' ? chosenItem : undefined;
  const exportRecords = (exported: TransferRecord[], name: string) =>
    download(`mid-2000-pc-${name}-${new Date().toISOString().slice(0, 10)}.json`, new Blob([writeTransfer(exported)], { type: 'application/json' }));
  const exportTarget = () => {
    if (loneContent) void contentBlob(loneContent).then((content) => download(fileNameOf(loneContent), content));
    else exportRecords(records, target.length === 1 && target[0].kind === 'setting' ? target[0].entry.label : 'selection');
  };

  const recordName = (record: TransferRecord): string => {
    if (record.kind === 'disk') return t('named', { name: t('item.disk'), machine: machineName(record.machine) });
    const { machine, name, entry } = ownerOf(record.key)!;
    return t('named', { name: itemName({ kind: 'setting', name, entry } as StoredItem), machine: machineName(machine) });
  };
  const importFile = async (file: File) => {
    const result = readTransfer(await file.text());
    if ('error' in result) {
      show('error', `${t('import.refused', { file: file.name })}\n\n${t(`import.error.${result.error}`, { item: result.item })}`);
      return;
    }
    const isStored = (record: TransferRecord) =>
      items.some((item) => (record.kind === 'disk' ? item.kind === 'tree' && item.machine === record.machine : item.kind === 'setting' && item.key === record.key));
    const replaced = result.records.filter(isStored);
    const added = result.records.filter((record) => !isStored(record));
    const text = [
      t('import.from', { file: file.name, date: new Intl.DateTimeFormat(i18n.language, { dateStyle: 'long', timeStyle: 'short' }).format(result.exportedAt) }),
      ...(replaced.length > 0 ? [`${t('import.replaces', { count: replaced.length })}\n${listNames(replaced.map(recordName))}`] : []),
      ...(added.length > 0 ? [`${t('import.adds', { count: added.length })}\n${listNames(added.map(recordName))}`] : []),
      t('restart'),
    ].join('\n\n');
    setDialog({ kind: 'confirm', title: t('import.title'), text, changes: importOf(result.records) });
  };

  const persist = async () => {
    const isGranted = await askPersistence();
    await refresh();
    show(isGranted ? 'info' : 'warning', t(isGranted ? 'persistence.granted' : 'persistence.refused'));
  };

  const up: Command = { label: t('command.up'), icon: UpIcon, disabled: !parent, onClick: () => parent && goTo(parent.id) };
  const reload: Command = { label: t('command.refresh'), info: 'F5', icon: RefreshIcon, onClick: () => void refresh() };
  const importing: Command = {
    label: t('command.import'),
    icon: ImportIcon,
    onClick: () => (isRemoteSession() ? show('error', t('remote')) : picker.current?.click()),
  };
  const exporting: Command = { label: t('command.export'), icon: ExportIcon, disabled: !loneContent && records.length === 0, onClick: exportTarget };
  const deleting: Command = { label: t('command.delete'), info: t('command.deleteKey'), icon: DeleteIcon, disabled: target.length === 0, onClick: () => askDelete(target, target.length === items.length) };
  const properties: Command = { label: t('command.properties'), icon: PropertiesIcon, disabled: !chosenItem, onClick: () => chosenItem && setDialog({ kind: 'properties', item: chosenItem }) };
  const treeToggle: Command = { label: t('command.tree'), icon: TreeIcon, mark: showsTree && 'check', onClick: () => setShowsTree(!showsTree) };
  const help: Command = { label: t('command.help'), icon: HelpIcon, onClick: () => openHelp() };

  useWindowKeys(
    windowId,
    { F5: () => void refresh(), Delete: () => askDelete(target, target.length === items.length), Backspace: () => parent && goTo(parent.id) },
    dialog === null && menu === null && !isBusy
  );

  const openMenu = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setMenu({ x: event.clientX, y: event.clientY });
  };
  const chosenNode = chosenRows.length === 1 ? chosenRows[0].node : undefined;
  const contextItems: (MenuEntry | null)[] = [
    ...(chosenNode ? [{ label: t('command.open'), onClick: () => enter(chosenNode) }, null] : []),
    { ...exporting },
    deleting,
    null,
    chosenNode || chosenRows.length === 0 ? reload : properties,
  ];

  const settings = items.filter(({ kind }) => kind === 'setting');
  const path = (() => {
    const names: string[] = [];
    for (let current: StorageNode | undefined = node; current; ) {
      names.unshift(nodeName(current));
      const child: StorageNode = current;
      current = [...nodes.values()].find(({ children }) => children.includes(child));
    }
    return names.join(' > ');
  })();

  return (
    <div className={styles.window} aria-busy={isBusy || quota === null}>
      <MenuBar
        menus={[
          {
            label: t('menu.file'),
            items: [
              importing,
              null,
              exporting,
              { label: t('command.exportAll'), disabled: items.length === 0, onClick: () => exportRecords(recordsOf(items), t('wholeFile')) },
              null,
              { label: t('command.exit'), onClick: () => useWindowsStore.getState().closeWindow(windowId) },
            ],
          },
          {
            label: t('menu.action'),
            items: [
              reload,
              null,
              deleting,
              { label: t('command.deleteAll'), disabled: items.length === 0, onClick: () => askDelete(items, true) },
              null,
              { label: t('command.persist'), disabled: quota?.isPersisted !== false, onClick: () => void persist() },
              null,
              properties,
            ],
          },
          {
            label: t('menu.view'),
            items: [treeToggle, { label: t('command.content'), mark: showsContent && 'check', onClick: () => setShowsContent(!showsContent) }],
          },
          { label: tCommon('helpMenu'), items: [help, null, { label: t('about.title'), onClick: () => setDialog({ kind: 'about' }) }] },
        ]}
      />
      <WindowToolbar className={styles.toolbar}>
        {[up, treeToggle, null, reload, null, importing, exporting, null, deleting, properties, null, help].map((command, index) =>
          command ? (
            <WindowToolbarButton key={command.label} icon={command.icon} title={command.label} aria-label={command.label} disabled={command.disabled} onClick={command.onClick} />
          ) : (
            <i key={index} />
          )
        )}
      </WindowToolbar>

      <div className={styles.panes}>
        {showsTree && (
          <div className={styles.tree}>
            <Tree
              nodes={['root']}
              childrenOf={(id) => nodes.get(id)?.children.map((child) => child.id) ?? []}
              labelOf={(id) => nodeName(nodes.get(id)!)}
              iconOf={(id) => nodeIcon(nodes.get(id)!)}
              open={open}
              selected={node.id}
              onSelect={goTo}
              onToggle={(id) => setOpen(open.includes(id) ? open.filter((other) => other !== id) : [...open, id])}
              onNodeMenu={(event, id) => {
                goTo(id);
                openMenu(event);
              }}
            />
          </div>
        )}
        <div className={styles.details}>
          {node.kind === 'root' && quota && (
            <Overview quota={quota} localCharacters={settings.reduce((sum, { key, text }) => sum + key.length + text.length, 0)} onAskPersistence={() => void persist()} />
          )}
          <ItemList key={node.id} rows={rows} selected={selected} onSelect={setSelected} onOpen={openRow} onMenu={openMenu} />
          {showsContent && node.items.length > 0 && node.kind !== 'root' && (
            <div className={styles.contentPane}>{chosenItem ? <ItemContent key={chosenItem.id} item={chosenItem} /> : <p className={styles.empty}>{t('chooseItem')}</p>}</div>
          )}
        </div>
      </div>

      <WindowStatusBar className={styles.statusBar}>
        <StatusBarItem>{path}</StatusBarItem>
        <StatusBarItem>{t(chosenRows.length > 0 ? 'status.selected' : 'status.items', { count: target.length })}</StatusBarItem>
        <StatusBarItem>{formatBytes(target.reduce((sum, { size }) => sum + size, 0))}</StatusBarItem>
      </WindowStatusBar>

      <input
        ref={picker}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={({ target: input }) => {
          const file = input.files?.[0];
          input.value = '';
          if (file) void importFile(file);
        }}
      />
      {menu && (
        <ContextMenu {...menu} onClose={() => setMenu(null)}>
          {contextItems.map((entry, index) =>
            entry ? <MenuItem key={entry.label} label={entry.label} disabled={entry.disabled} onClick={entry.onClick} /> : <MenuSeparator key={index} />
          )}
        </ContextMenu>
      )}
      {dialog?.kind === 'about' && <AboutStorage windowId={windowId} onClose={close} />}
      {dialog?.kind === 'properties' && <ItemProperties windowId={windowId} item={dialog.item} onClose={close} />}
      {dialog?.kind === 'confirm' && (
        <MessageBox
          windowId={windowId}
          title={dialog.title}
          icon="warning"
          message={dialog.text}
          confirmLabel={tCommon('dialog.yes')}
          onConfirm={() => apply(dialog.changes)}
          cancelLabel={tCommon('dialog.no')}
          onCancel={close}
        />
      )}
      {dialog?.kind === 'message' && (
        <MessageBox
          windowId={windowId}
          title={tCommon('apps.storageManager')}
          icon={dialog.icon}
          message={dialog.text}
          confirmLabel={tCommon('dialog.ok')}
          onConfirm={() => {
            close();
            dialog.onClose?.();
          }}
        />
      )}
    </div>
  );
};

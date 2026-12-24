import React, { useEffect, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './tools.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import { useFsStore } from '@/common/fs';
import { useComputerStore } from '@/common/stores/computerStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { escapeHtml } from '@/common/utils/escapeHtml';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { RenameInput } from '@/components/atoms/RenameInput/RenameInput';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { MenuBar, MenuEntry } from '@/components/molecules/MenuBar/MenuBar';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import { usePrinting } from '@/components/organisms/Printing/usePrinting';
import RegeditIcon from '@/assets/icons/regedit.svg';
import NumberIcon from '@/assets/icons/reg-number.png';
import TextIcon from '@/assets/icons/reg-string.png';
import FolderIcon from '@/assets/icons/folder.svg';
import ComputerIcon from '@/assets/icons/my-computer.svg';
import {
  addKey, childKeys, deleteKey, deleteValue, exportKey, FAVORITES_KEY, FIND_ALL, findNext, formatData, freeName, HIVES, importKeys,
  isCustomKey, isCustomValue, parentKey, REGISTRY_SOURCES, RegistryValue, renameKey, ValueType, valuesOf, writeValue,
} from '../registry';
import { BinaryDataDialog, FavoriteDialog, FindDialog, NetworkDialog, RemoveFavoritesDialog, ValueDialog } from './RegistryDialogs';
import { Tree } from './Tree';

const ROOT = '';
const childrenOf = (path: string): string[] => (path === ROOT ? HIVES : childKeys(path));
const nameOfKey = (path: string): string => path.split('\\').pop()!;

type OpenDialog =
  | { kind: 'edit' | 'editBinary' | 'binaryData'; value: RegistryValue }
  | { kind: 'delete' | 'find' | 'export' | 'import' | 'loadHive' | 'network' | 'favorite' | 'removeFavorites' | 'about' }
  | { kind: 'question'; path: string }
  | { kind: 'message'; title: string; text: string; icon: 'error' | 'info' };

/** Commandes de menu, telles que `ContextMenu` les attend. */
const Entries: React.FC<{ items: (MenuEntry | null)[] }> = ({ items }) => (
  <>
    {items.map((entry, index) =>
      entry === null ? (
        <MenuSeparator key={index} />
      ) : (
        <MenuItem key={entry.label} label={entry.label} disabled={entry.disabled} primary={index === 0} onClick={entry.onClick}>
          {entry.items && (
            <FloatingMenu>
              <Entries items={entry.items} />
            </FloatingMenu>
          )}
        </MenuItem>
      )
    )}
  </>
);

/** Éditeur du Registre (`regedit.exe`). */
export const RegistryEditorMainWindow: React.FC<SingleWindowProps<DocumentLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('SystemTools', { keyPrefix: 'regedit' });
  const { t: tCommon } = useTranslation();
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const [selected, setSelected] = useState(ROOT);
  const [open, setOpen] = useState<string[]>([ROOT]);
  const [valueName, setValueName] = useState<string | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; target: 'key' | 'value' | 'values' } | null>(null);
  const [search, setSearch] = useState({ query: '', options: FIND_ALL });
  /** Clé ou valeur dont on tape le nouveau nom. */
  const [renaming, setRenaming] = useState<'key' | 'value' | null>(null);
  const [hasStatusBar, setHasStatusBar] = useState(true);
  const [treeWidth, setTreeWidth] = useState<number | null>(null);
  const [isSplitting, setIsSplitting] = useState(false);
  const panes = useRef<HTMLDivElement>(null);
  // Ouvert par un double-clic sur un fichier .reg, l'Éditeur ne fait que poser sa question.
  const [isImportOnly] = useState(args !== undefined);

  useEffect(() => {
    const stops = REGISTRY_SOURCES.map((store) => store.subscribe(() => refresh()));
    return () => stops.forEach((stop) => stop());
  }, []);

  const values = selected === ROOT ? [] : valuesOf(selected);
  const value = values.find(({ name }) => name === valueName) ?? null;
  const close = () => setDialog(null);
  const fail = (title: string, text: string) => setDialog({ kind: 'message', title, text, icon: 'error' });
  const exit = () => useWindowsStore.getState().closeWindow(windowId);
  const favorites = valuesOf(FAVORITES_KEY).filter(({ name }) => name !== '');
  const printing = usePrinting({
    windowId,
    name: t('title'),
    getHtml: () => `<div style="font: 13px/16px 'Courier New', monospace; white-space: pre-wrap; overflow-wrap: anywhere">${escapeHtml(exportKey(selected))}</div>`,
  });

  useEffect(() => {
    if (args) setDialog({ kind: 'question', path: args.path });
  }, [args]);

  const importFile = (path: string) => {
    const result = importKeys(useFsStore.getState().readFile(path));
    if (result === 'done') setDialog({ kind: 'message', title: t('title'), text: t('importDone', { path }), icon: 'info' });
    else fail(t('importTitle'), t(result === 'invalid' ? 'importInvalid' : 'importPartial', { path }));
  };

  const reveal = (path: string) => {
    const parts = path.split('\\');
    const parents = parts.slice(0, -1).map((_, index) => parts.slice(0, index + 1).join('\\'));
    setOpen((current) => [...new Set([...current, ROOT, ...parents])]);
  };
  const select = (path: string) => {
    setSelected(path);
    setValueName(null);
  };
  const createKey = () => {
    const name = freeName(childKeys(selected).map(nameOfKey), (number) => t('newKeyName', { number }));
    addKey(`${selected}\\${name}`);
    reveal(`${selected}\\${name}`);
    select(`${selected}\\${name}`);
    setRenaming('key');
  };
  const createValue = (type: ValueType) => () => {
    const name = freeName(values.map((other) => other.name), (number) => t('newValueName', { number }));
    writeValue({ path: selected, name, type, data: type === 'REG_DWORD' ? 0 : '' });
    setValueName(name);
    setRenaming('value');
  };
  const find = ({ query, options } = search) => {
    if (query === '') {
      setDialog({ kind: 'find' });
      return;
    }
    const found = findNext(query, { path: selected === ROOT ? HIVES[0] : selected, name: valueName }, options);
    if (!found) {
      setDialog({ kind: 'message', title: t('title'), text: t('searchDone'), icon: 'info' });
      return;
    }
    reveal(found.path);
    setSelected(found.path);
    setValueName(found.name);
  };
  const isRoot = selected === ROOT;
  const isHive = HIVES.includes(selected);
  // La valeur « (par défaut) » n'a pas de nom à changer.
  const canRename = value ? value.name !== '' : !isRoot && !isHive;
  const canDelete = value ? true : !isRoot && !isHive;
  const askRename = () => {
    if (!canRename) return;
    if (value ? !isCustomValue(value) : !isCustomKey(selected)) {
      fail(t(value ? 'renameValueTitle' : 'renameKeyTitle'), t(value ? 'renameValueError' : 'renameKeyError', { name: value?.name ?? nameOfKey(selected) }));
    } else setRenaming(value ? 'value' : 'key');
  };
  const askDelete = () => {
    if (canDelete) setDialog({ kind: 'delete' });
  };
  const renameSelectedKey = (path: string, text: string) => {
    setRenaming(null);
    const name = text.trim();
    const current = nameOfKey(path);
    if (name === current) return;
    const siblings = childKeys(parentKey(path)).map((other) => nameOfKey(other).toLowerCase());
    const problem =
      name === '' ? 'keyEmpty' : name.includes('\\') ? 'keyBackslash' : siblings.includes(name.toLowerCase()) && name.toLowerCase() !== current.toLowerCase() ? 'keyExists' : null;
    if (problem) fail(t('renameKeyTitle'), t(problem, { name: current }));
    else {
      const next = renameKey(path, name);
      setOpen((paths) => paths.map((other) => (`${other}\\`.startsWith(`${path}\\`) ? next + other.slice(path.length) : other)));
      setSelected(next);
    }
  };
  const renameSelectedValue = (current: string, text: string) => {
    setRenaming(null);
    const name = text.trim();
    const entry = values.find((other) => other.name === current);
    if (!entry || name === current) return;
    const exists = values.some((other) => other !== entry && other.name.toLowerCase() === name.toLowerCase());
    if (name === '' || exists) {
      fail(t('renameValueTitle'), t(exists ? 'valueExists' : 'valueEmpty', { name: current }));
      return;
    }
    deleteValue(entry);
    writeValue({ ...entry, name });
    setValueName(name);
  };
  const remove = () => {
    if (value ? !isCustomValue(value) : !isCustomKey(selected)) {
      if (value) fail(t('deleteValueFailTitle'), t('deleteValueError'));
      else fail(t('deleteKeyFailTitle'), t('deleteKeyError', { name: nameOfKey(selected) }));
      return;
    }
    if (value) deleteValue(value);
    else {
      deleteKey(selected);
      setSelected(parentKey(selected));
    }
    setValueName(null);
    close();
  };

  useWindowKeys(
    windowId,
    {
      F3: () => find(),
      F5: refresh,
      F2: askRename,
      'Ctrl+P': printing.print,
      F1: () => openHelp('regedit'),
      'Ctrl+F': () => setDialog({ kind: 'find' }),
      Delete: askDelete,
      Enter: () => value && setDialog({ kind: 'edit', value }),
    },
    dialog === null && renaming === null
  );

  const newMenu: MenuEntry = {
    label: t('new'),
    disabled: isRoot,
    items: [
      { label: t('key'), onClick: createKey },
      null,
      { label: t('stringValue'), onClick: createValue('REG_SZ') },
      { label: t('binaryValue'), onClick: createValue('REG_BINARY') },
      { label: t('dwordValue'), onClick: createValue('REG_DWORD') },
      { label: t('multiValue'), onClick: createValue('REG_MULTI_SZ') },
      { label: t('expandValue'), onClick: createValue('REG_EXPAND_SZ') },
    ],
  };
  const modifyItems: MenuEntry[] = value
    ? [
        { label: t('modify'), onClick: () => setDialog({ kind: 'edit', value }) },
        { label: t('modifyBinary'), onClick: () => setDialog({ kind: 'editBinary', value }) },
      ]
    : [];
  const deleteItem: MenuEntry = { label: t('delete'), info: t('deleteKey'), disabled: !canDelete, onClick: askDelete };
  const renameItem: MenuEntry = { label: t('rename'), disabled: !canRename, onClick: askRename };
  const copyItem: MenuEntry = { label: t('copyName'), disabled: isRoot, onClick: () => void navigator.clipboard?.writeText(selected).catch(() => undefined) };
  const permissions: MenuEntry = { label: t('permissions'), disabled: true };
  const toggle = (path: string) => setOpen(open.includes(path) ? open.filter((other) => other !== path) : [...open, path]);
  const expandItem: MenuEntry = {
    label: t(open.includes(selected) && childrenOf(selected).length > 0 ? 'collapse' : 'expand'),
    disabled: childrenOf(selected).length === 0,
    onClick: () => toggle(selected),
  };
  const exportItem = (label: string): MenuEntry => ({ label, onClick: () => setDialog({ kind: 'export' }) });

  const contextItems: Record<'key' | 'value' | 'values', (MenuEntry | null)[]> = {
    key: isRoot
      ? [expandItem, null, exportItem(t('exportShort'))]
      : [
          expandItem,
          newMenu,
          { label: t('findShort'), onClick: () => setDialog({ kind: 'find' }) },
          null,
          deleteItem,
          renameItem,
          null,
          exportItem(t('exportShort')),
          permissions,
          null,
          copyItem,
        ],
    value: [...modifyItems, null, deleteItem, renameItem],
    values: [newMenu],
  };
  const openMenu = (event: React.MouseEvent, target: 'key' | 'value' | 'values') => {
    event.preventDefault();
    event.stopPropagation();
    if (target !== 'values' || !isRoot) setMenu({ x: event.clientX, y: event.clientY, target });
  };

  /** Le trait de séparation suit la souris, tenue ou non, jusqu'au clic suivant. */
  const followSplit = ({ clientX }: React.PointerEvent) => {
    const box = panes.current?.getBoundingClientRect();
    if (box) setTreeWidth(Math.max(40, Math.min(box.width - 60, clientX - box.left)));
  };

  return (
    <div className={styles.window}>
      <MenuBar
        menus={[
          {
            label: t('file'),
            items: [
              { label: t('import'), onClick: () => setDialog({ kind: 'import' }) },
              exportItem(t('export')),
              null,
              { label: t('loadHive'), disabled: selected !== 'HKEY_LOCAL_MACHINE' && selected !== 'HKEY_USERS', onClick: () => setDialog({ kind: 'loadHive' }) },
              { label: t('unloadHive'), disabled: true },
              null,
              { label: t('connect'), onClick: () => setDialog({ kind: 'network' }) },
              { label: t('disconnect'), disabled: true },
              null,
              { label: t('print'), info: 'Ctrl+P', onClick: printing.print },
              null,
              { label: t('exit'), onClick: exit },
            ],
          },
          {
            label: t('edit'),
            items: [
              ...(value ? [...modifyItems, null] : []),
              newMenu,
              null,
              permissions,
              null,
              deleteItem,
              renameItem,
              null,
              copyItem,
              null,
              { label: t('find'), info: 'Ctrl+F', onClick: () => setDialog({ kind: 'find' }) },
              { label: t('findNext'), info: 'F3', onClick: () => find() },
            ],
          },
          {
            label: t('view'),
            items: [
              { label: t('statusBar'), mark: hasStatusBar && 'check', onClick: () => setHasStatusBar(!hasStatusBar) },
              null,
              { label: t('split'), onClick: () => setIsSplitting(true) },
              null,
              { label: t('binaryData'), disabled: !value, onClick: () => value && setDialog({ kind: 'binaryData', value }) },
              null,
              { label: t('refresh'), info: 'F5', onClick: refresh },
            ],
          },
          {
            label: t('favorites'),
            items: [
              { label: t('addFavorite'), disabled: isRoot, onClick: () => setDialog({ kind: 'favorite' }) },
              { label: t('removeFavorite'), disabled: favorites.length === 0, onClick: () => setDialog({ kind: 'removeFavorites' }) },
              ...(favorites.length > 0 ? [null] : []),
              ...favorites.map(({ name, data }) => ({
                label: name,
                onClick: () => {
                  reveal(String(data));
                  select(String(data));
                },
              })),
            ],
          },
          {
            label: tCommon('helpMenu'),
            items: [
              { label: t('helpTopics'), info: 'F1', onClick: () => openHelp('regedit') },
              null,
              { label: t('about'), onClick: () => setDialog({ kind: 'about' }) },
            ],
          },
        ]}
      />
      <div
        ref={panes}
        className={styles.panes}
        data-splitting={isSplitting || undefined}
        style={treeWidth === null ? undefined : ({ '--tree-width': `${treeWidth}px` } as React.CSSProperties)}
        onContextMenu={(event) => event.preventDefault()}
        onPointerMove={isSplitting ? followSplit : undefined}
        onPointerUp={() => setIsSplitting(false)}
      >
        <Tree
          nodes={[ROOT]}
          childrenOf={childrenOf}
          labelOf={(path) => (path === ROOT ? t('computer') : nameOfKey(path))}
          iconOf={(path) => (path === ROOT ? ComputerIcon : FolderIcon)}
          open={open}
          selected={selected}
          onSelect={select}
          onToggle={toggle}
          renaming={renaming === 'key' ? selected : null}
          onRename={renameSelectedKey}
          onCancelRename={() => setRenaming(null)}
          onNodeMenu={(event, path) => {
            if (path !== selected) select(path);
            setValueName(null);
            openMenu(event, 'key');
          }}
        />
        <div className={styles.splitter} onPointerDown={() => setIsSplitting(true)} />
        <div className={styles.table} onMouseDown={() => setValueName(null)} onContextMenu={(event) => openMenu(event, 'values')}>
          <table>
            <thead>
              <tr>
                <th>{t('name')}</th>
                <th>{t('type')}</th>
                <th>{t('data')}</th>
              </tr>
            </thead>
            <tbody>
              {values.map((entry) => (
                <tr
                  key={entry.name}
                  aria-selected={entry.name === valueName}
                  onMouseDown={(event) => {
                    event.stopPropagation();
                    setValueName(entry.name);
                  }}
                  onDoubleClick={() => setDialog({ kind: 'edit', value: entry })}
                  onContextMenu={(event) => openMenu(event, 'value')}
                >
                  <td>
                    <img src={entry.type === 'REG_DWORD' || entry.type === 'REG_BINARY' ? NumberIcon : TextIcon} alt="" />
                    {renaming === 'value' && entry.name === valueName ? (
                      <RenameInput itemKey={entry.name} name={entry.name} onCommit={renameSelectedValue} onCancel={() => setRenaming(null)} />
                    ) : (
                      entry.name || t('defaultValue')
                    )}
                  </td>
                  <td>{entry.type}</td>
                  <td>{entry.data === '' && entry.name === '' ? t('notSet') : entry.data === '' && entry.type === 'REG_BINARY' ? t('emptyBinary') : formatData(entry)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {hasStatusBar && (
        <WindowStatusBar>
          <StatusBarItem>{[t('computer'), selected].filter(Boolean).join('\\')}</StatusBarItem>
        </WindowStatusBar>
      )}

      {menu && (
        <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)}>
          <Entries items={contextItems[menu.target]} />
        </ContextMenu>
      )}
      {printing.view}
      {printing.dialogs}
      {(dialog?.kind === 'edit' || dialog?.kind === 'editBinary') && (
        <ValueDialog
          windowId={windowId}
          value={dialog.value}
          isBinary={dialog.kind === 'editBinary'}
          onSubmit={(data) => {
            if (!writeValue({ ...dialog.value, data })) fail(t('editFailTitle'), t('invalidData', { name: dialog.value.name || t('defaultValue') }));
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === 'binaryData' && <BinaryDataDialog windowId={windowId} value={dialog.value} onClose={close} />}
      {dialog?.kind === 'find' && (
        <FindDialog
          windowId={windowId}
          initialQuery={search.query}
          initialOptions={search.options}
          onFind={(query, options) => {
            setSearch({ query, options });
            find({ query, options });
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === 'favorite' && (
        <FavoriteDialog
          windowId={windowId}
          initialName={nameOfKey(selected)}
          onSubmit={(name) => {
            if (favorites.some((other) => other.name.toLowerCase() === name.toLowerCase())) fail(t('favoriteFailTitle'), t('favoriteExists'));
            else writeValue({ path: FAVORITES_KEY, name, type: 'REG_SZ', data: selected });
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === 'removeFavorites' && (
        <RemoveFavoritesDialog
          windowId={windowId}
          names={favorites.map(({ name }) => name)}
          onSubmit={(names) => favorites.filter(({ name }) => names.includes(name)).forEach(deleteValue)}
          onClose={close}
        />
      )}
      {dialog?.kind === 'network' && (
        <NetworkDialog
          windowId={windowId}
          onSubmit={(name) =>
            fail(
              t('networkFailTitle'),
              name.replace(/^\\+/, '').toUpperCase() === useComputerStore.getState().name ? t('networkSelf') : t('networkError', { name })
            )
          }
          onClose={close}
        />
      )}
      {(dialog?.kind === 'import' || dialog?.kind === 'loadHive') && (
        <FileDialog
          windowId={windowId}
          mode="open"
          filters={dialog.kind === 'import' ? [{ label: t('registryFiles'), extensions: ['reg'] }, { label: t('allFiles') }] : [{ label: t('allFiles') }]}
          onSelect={(path) => (dialog.kind === 'import' ? importFile(path) : fail(t('hiveTitle'), t('hiveError', { path })))}
          onClose={close}
        />
      )}
      {dialog?.kind === 'question' && (
        <MessageBox
          windowId={windowId}
          title={t('title')}
          icon="question"
          message={t('importQuestion', { path: dialog.path })}
          confirmLabel={tDialog('yes')}
          onConfirm={() => importFile(dialog.path)}
          cancelLabel={tDialog('no')}
          onCancel={isImportOnly ? exit : close}
        />
      )}
      {dialog?.kind === 'delete' && (
        <MessageBox
          windowId={windowId}
          title={t(value ? 'deleteValueTitle' : 'deleteKeyTitle')}
          icon="warning"
          message={t(value ? 'deleteValueText' : 'deleteKeyText')}
          confirmLabel={tDialog('yes')}
          onConfirm={remove}
          cancelLabel={tDialog('no')}
          onCancel={close}
        />
      )}
      {dialog?.kind === 'message' && (
        <MessageBox windowId={windowId} title={dialog.title} icon={dialog.icon} message={dialog.text} confirmLabel={tDialog('ok')} onConfirm={isImportOnly ? exit : close} />
      )}
      {dialog?.kind === 'export' && (
        <FileDialog
          windowId={windowId}
          mode="save"
          filters={[{ label: t('registryFiles'), extensions: ['reg'] }]}
          onSelect={(path) => {
            useFsStore.getState().writeFile(/\.\w+$/.test(path) ? path : `${path}.reg`, exportKey(selected));
            tried('registre-fichier-reg');
            close();
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === 'about' && <AboutDialog windowId={windowId} title={t('about')} program={t('title')} icon={RegeditIcon} onClose={close} />}
    </div>
  );
};

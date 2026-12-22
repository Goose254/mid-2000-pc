import React, { useEffect, useReducer, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './tools.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useFsStore } from '@/common/fs';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuBar, MenuEntry } from '@/components/molecules/MenuBar/MenuBar';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import RegeditIcon from '@/assets/icons/regedit.svg';
import NumberIcon from '@/assets/icons/reg-number.svg';
import TextIcon from '@/assets/icons/reg-string.svg';
import FolderIcon from '@/assets/windows-icons/folder-16.png';
import ComputerIcon from '@/assets/windows-icons/mycomputer-16.png';
import {
  addKey, childKeys, deleteKey, deleteValue, exportKey, findNext, formatData, freeName, HIVES, isCustomKey, isCustomValue,
  REGISTRY_SOURCES, RegistryValue, renameKey, ValueType, valuesOf, writeValue,
} from '../registry';
import { Tree } from './Tree';

const ROOT = '';
const childrenOf = (path: string): string[] => (path === ROOT ? HIVES : childKeys(path));
const nameOfKey = (path: string): string => path.split('\\').pop()!;

type OpenDialog =
  | { kind: 'edit'; value: RegistryValue }
  | { kind: 'renameKey' }
  | { kind: 'renameValue'; value: RegistryValue }
  | { kind: 'delete' }
  | { kind: 'find' }
  | { kind: 'export' }
  | { kind: 'about' }
  | { kind: 'message'; text: string; icon: 'error' | 'info' };

/** Éditeur du Registre (`regedit.exe`). */
export const RegistryEditorMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('SystemTools', { keyPrefix: 'regedit' });
  const { t: tCommon } = useTranslation();
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const [selected, setSelected] = useState(ROOT);
  const [open, setOpen] = useState<string[]>([ROOT]);
  const [valueName, setValueName] = useState<string | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const stops = REGISTRY_SOURCES.map((store) => store.subscribe(() => refresh()));
    return () => stops.forEach((stop) => stop());
  }, []);

  const values = selected === ROOT ? [] : valuesOf(selected);
  const value = values.find(({ name }) => name === valueName) ?? null;
  const close = () => setDialog(null);
  const fail = (text: string) => setDialog({ kind: 'message', text, icon: 'error' });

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
    setDialog({ kind: 'renameKey' });
  };
  const createValue = (type: ValueType) => () => {
    const name = freeName(values.map((other) => other.name), (number) => t('newValueName', { number }));
    const created: RegistryValue = { path: selected, name, type, data: type === 'REG_DWORD' ? 0 : '' };
    writeValue(created);
    setValueName(name);
    setDialog({ kind: 'renameValue', value: created });
  };
  const search = (text = query) => {
    if (text === '') {
      setDialog({ kind: 'find' });
      return;
    }
    const found = findNext(text, { path: selected === ROOT ? HIVES[0] : selected, name: valueName });
    if (!found) {
      setDialog({ kind: 'message', text: t('searchDone'), icon: 'info' });
      return;
    }
    reveal(found.path);
    setSelected(found.path);
    setValueName(found.name);
  };
  const askRename = () => {
    if (value ? !isCustomValue(value) : !isCustomKey(selected)) fail(t('cannotRename'));
    else setDialog(value ? { kind: 'renameValue', value } : { kind: 'renameKey' });
  };
  const askDelete = () => {
    if (value ? !isCustomValue(value) : !isCustomKey(selected)) fail(t('cannotDelete'));
    else setDialog({ kind: 'delete' });
  };
  const remove = () => {
    if (value) deleteValue(value);
    else {
      deleteKey(selected);
      setSelected(selected.slice(0, selected.lastIndexOf('\\')));
    }
    setValueName(null);
    close();
  };

  useWindowKeys(
    windowId,
    {
      F3: () => search(),
      F5: refresh,
      F2: () => selected !== ROOT && askRename(),
      'Ctrl+F': () => setDialog({ kind: 'find' }),
      Delete: () => selected !== ROOT && askDelete(),
      Enter: () => value && setDialog({ kind: 'edit', value }),
    },
    dialog === null
  );

  const isRoot = selected === ROOT;
  const editItems: (MenuEntry | null)[] = [
    { label: t('modify'), disabled: !value, onClick: () => value && setDialog({ kind: 'edit', value }) },
    null,
    {
      label: t('new'),
      disabled: isRoot,
      items: [
        { label: t('key'), onClick: createKey },
        null,
        { label: t('stringValue'), onClick: createValue('REG_SZ') },
        { label: t('dwordValue'), onClick: createValue('REG_DWORD') },
      ],
    },
    null,
    { label: t('delete'), info: t('deleteKey'), disabled: isRoot, onClick: askDelete },
    { label: t('rename'), info: 'F2', disabled: isRoot, onClick: askRename },
    null,
    { label: t('copyName'), disabled: isRoot, onClick: () => void navigator.clipboard?.writeText(selected).catch(() => undefined) },
  ];

  return (
    <div className={styles.window}>
      <MenuBar
        menus={[
          {
            label: t('file'),
            items: [
              { label: t('export'), disabled: isRoot, onClick: () => setDialog({ kind: 'export' }) },
              null,
              { label: t('exit'), onClick: () => useWindowsStore.getState().closeWindow(windowId) },
            ],
          },
          { label: t('edit'), items: [...editItems, null, { label: t('find'), info: 'Ctrl+F', onClick: () => setDialog({ kind: 'find' }) }, { label: t('findNext'), info: 'F3', onClick: () => search() }] },
          { label: t('view'), items: [{ label: t('refresh'), info: 'F5', onClick: refresh }] },
          { label: tCommon('helpMenu'), items: [{ label: t('about'), onClick: () => setDialog({ kind: 'about' }) }] },
        ]}
      />
      <div
        className={styles.panes}
        onContextMenu={(event) => {
          event.preventDefault();
          setMenu({ x: event.clientX, y: event.clientY });
        }}
      >
        <Tree
          nodes={[ROOT]}
          childrenOf={childrenOf}
          labelOf={(path) => (path === ROOT ? t('computer') : nameOfKey(path))}
          iconOf={(path) => (path === ROOT ? ComputerIcon : FolderIcon)}
          open={open}
          selected={selected}
          onSelect={select}
          onToggle={(path) => setOpen(open.includes(path) ? open.filter((other) => other !== path) : [...open, path])}
        />
        <div className={styles.table} onMouseDown={() => setValueName(null)}>
          <table>
            <thead>
              <tr>
                <th>{t('name')}</th>
                <th>Type</th>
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
                >
                  <td>
                    <img src={entry.type === 'REG_DWORD' ? NumberIcon : TextIcon} alt="" />
                    {entry.name || t('defaultValue')}
                  </td>
                  <td>{entry.type}</td>
                  <td>{entry.name === '' && entry.data === '' ? t('notSet') : formatData(entry)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <WindowStatusBar>
        <StatusBarItem>{[t('computer'), selected].filter(Boolean).join('\\')}</StatusBarItem>
      </WindowStatusBar>

      {menu && (
        <ContextMenu {...menu} onClose={() => setMenu(null)}>
          {editItems.map((entry, index) =>
            entry === null ? (
              <MenuSeparator key={index} />
            ) : entry.items ? null : (
              <MenuItem key={entry.label} label={entry.label} disabled={entry.disabled} onClick={entry.onClick} />
            )
          )}
        </ContextMenu>
      )}
      {dialog?.kind === 'edit' && (
        <ValueDialog
          windowId={windowId}
          value={dialog.value}
          onSubmit={(data) => (writeValue({ ...dialog.value, data }) ? close() : fail(t('invalidData')))}
          onClose={close}
        />
      )}
      {dialog?.kind === 'renameKey' && (
        <NameDialog
          windowId={windowId}
          initialName={nameOfKey(selected)}
          onSubmit={(name) => setSelected(renameKey(selected, name))}
          onClose={close}
        />
      )}
      {dialog?.kind === 'renameValue' && (
        <NameDialog
          windowId={windowId}
          initialName={dialog.value.name}
          onSubmit={(name) => {
            deleteValue(dialog.value);
            writeValue({ ...dialog.value, name });
            setValueName(name);
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === 'find' && (
        <FormDialog windowId={windowId} title={t('findTitle')} isValid={query.trim() !== ''} onSubmit={() => window.setTimeout(() => search(query))} onClose={close}>
          <label className={styles.row}>
            {t('findWhat')}
            <Input value={query} autoFocus onChange={({ target }) => setQuery(target.value)} />
          </label>
        </FormDialog>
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
        <MessageBox windowId={windowId} title={t('title')} icon={dialog.icon} message={dialog.text} confirmLabel={tDialog('ok')} onConfirm={close} />
      )}
      {dialog?.kind === 'export' && (
        <FileDialog
          windowId={windowId}
          mode="save"
          filters={[{ label: t('registryFiles'), extensions: ['reg'] }]}
          onSelect={(path) => {
            useFsStore.getState().writeFile(/\.\w+$/.test(path) ? path : `${path}.reg`, exportKey(selected));
            close();
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === 'about' && <AboutDialog windowId={windowId} title={t('about')} program={t('title')} icon={RegeditIcon} onClose={close} />}
    </div>
  );
};

interface NameDialogProps {
  windowId: string;
  initialName: string;
  onSubmit: (name: string) => void;
  onClose: () => void;
}

const NameDialog: React.FC<NameDialogProps> = ({ windowId, initialName, onSubmit, onClose }) => {
  const { t } = useTranslation('SystemTools', { keyPrefix: 'regedit' });
  const [name, setName] = useState(initialName);
  return (
    <FormDialog windowId={windowId} title={t('rename')} isValid={name.trim() !== '' && !name.includes('\\')} onSubmit={() => onSubmit(name.trim())} onClose={onClose}>
      <label className={styles.field}>
        {t('nameLabel')}
        <Input value={name} autoFocus onFocus={({ target }) => target.select()} onChange={({ target }) => setName(target.value)} />
      </label>
    </FormDialog>
  );
};

interface ValueDialogProps {
  windowId: string;
  value: RegistryValue;
  onSubmit: (data: string | number) => void;
  onClose: () => void;
}

/** « Modification de la chaîne » ou « Édition de la valeur DWORD », en hexadécimal ou en décimal. */
const ValueDialog: React.FC<ValueDialogProps> = ({ windowId, value, onSubmit, onClose }) => {
  const { t } = useTranslation('SystemTools', { keyPrefix: 'regedit' });
  const isNumber = value.type === 'REG_DWORD';
  const [base, setBase] = useState(16);
  const [text, setText] = useState(isNumber ? Number(value.data).toString(16) : String(value.data));
  const pattern = base === 16 ? /^[0-9a-f]{1,8}$/i : /^\d{1,10}$/;
  const isValid = !isNumber || (pattern.test(text) && parseInt(text, base) <= 0xffffffff);
  const changeBase = (next: number) => () => {
    if (isValid) setText(parseInt(text, base).toString(next));
    setBase(next);
  };
  return (
    <FormDialog
      windowId={windowId}
      title={t(isNumber ? 'editNumber' : 'editText')}
      isValid={isValid}
      // Après la fermeture de cette boîte : un refus en ouvre une autre.
      onSubmit={() => window.setTimeout(() => onSubmit(isNumber ? parseInt(text, base) : text))}
      onClose={onClose}
    >
      <label className={styles.field}>
        {t('valueName')}
        <Input value={value.name || t('defaultValue')} readOnly />
      </label>
      <label className={styles.field}>
        {t('valueData')}
        <Input value={text} autoFocus onFocus={({ target }) => target.select()} onChange={({ target }) => setText(target.value)} />
      </label>
      {isNumber && (
        <fieldset>
          <legend>{t('base')}</legend>
          <Radio name="base" label={t('hexadecimal')} checked={base === 16} onChange={changeBase(16)} />
          <Radio name="base" label={t('decimal')} checked={base === 10} onChange={changeBase(10)} />
        </fieldset>
      )}
    </FormDialog>
  );
};

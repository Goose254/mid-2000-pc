import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from 'zustand';
import styles from './program.module.scss';

import { useProcessesStore } from '@/common/stores/processesStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { getWorkArea } from '@/common/utils/workArea';
import type { ProgramProcess } from '../runtime/ProgramProcess';
import type { Answer, MessageButtons } from '../runtime/protocol';
import type { ProgramDialog } from '../runtime/view';
import { Control } from './Control';
import { useGameKeys } from './useGameKeys';

/** Réponses d'une boîte : bouton principal, refus, annulation. */
const REPLIES: Record<MessageButtons, { confirm: Answer; deny?: Answer; cancel?: Answer }> = {
  ok: { confirm: 'ok' },
  okCancel: { confirm: 'ok', cancel: 'cancel' },
  yesNo: { confirm: 'yes', cancel: 'no' },
  yesNoCancel: { confirm: 'yes', deny: 'no', cancel: 'cancel' },
};

/** Demande un fichier du vrai ordinateur : le navigateur montre sa propre boîte de choix. */
const ImportQuestion: React.FC<{ process: ProgramProcess; dialog: Extract<ProgramDialog, { type: 'import' }> }> = ({ process, dialog }) => {
  const { t } = useTranslation('Programs');
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <MessageBox
        windowId={process.windowId}
        title={process.name}
        icon="question"
        message={<div className={styles.message}>{dialog.text}</div>}
        confirmLabel={t('setup.browse')}
        onConfirm={() => inputRef.current?.click()}
        cancelLabel={t('common:dialog.cancel')}
        onCancel={() => void process.importFile(null)}
      />
      <input ref={inputRef} type="file" accept={`.${dialog.extension}`} hidden onChange={({ target }) => target.files?.[0] && void process.importFile(target.files[0])} />
    </>
  );
};

const Question: React.FC<{ process: ProgramProcess; dialog: ProgramDialog }> = ({ process, dialog }) => {
  const { t } = useTranslation('common', { keyPrefix: 'dialog' });
  const { windowId } = process;
  if (dialog.type === 'import') return <ImportQuestion process={process} dialog={dialog} />;
  if (dialog.type === 'file') {
    // Un nom proposé peut porter son dossier.
    const [, directory, name] = /^(.*\\)?(.*)$/.exec(dialog.name) ?? [];
    return (
      <FileDialog
        windowId={windowId}
        mode={dialog.isSave ? 'save' : 'open'}
        initialName={name}
        {...(directory && { initialDirectory: directory })}
        filters={dialog.filters}
        onSelect={(path) => process.chooseFile(path)}
        onClose={() => process.chooseFile(null)}
      />
    );
  }
  const { confirm, deny, cancel } = REPLIES[dialog.buttons];
  return (
    <MessageBox
      windowId={windowId}
      title={process.name}
      icon={dialog.icon}
      message={<div className={styles.message}>{dialog.text}</div>}
      confirmLabel={t(confirm)}
      onConfirm={() => process.answer(confirm)}
      {...(deny && { denyLabel: t(deny), onDeny: () => process.answer(deny) })}
      {...(cancel && { cancelLabel: t(cancel), onCancel: () => process.answer(cancel) })}
    />
  );
};

const isField = (target: EventTarget | null): boolean => target instanceof Element && target.closest('input:not([type=range]), textarea, [data-select], [data-popup]') !== null;

/** Fenêtre d'un programme : ses menus, ses contrôles et sa barre d'état. */
export const ProgramWindow: React.FC<{ process: ProgramProcess; pid: string }> = ({ process, pid }) => {
  const { windowId } = process;
  const { size, menus, controls, status, dialogs, focus, hasGameKeys } = useStore(process.view);
  const isHung = useProcessesStore((state) => state.processes[pid]?.isHung ?? false);
  const isActive = useWindowsStore((state) => state.windows.some(({ id, isActive: isOn }) => id === windowId && isOn));
  const pageRef = useRef<HTMLDivElement>(null);
  const [width, height] = size ?? [0, 0];
  const hasStatus = status !== null;
  const isFree = dialogs.length === 0 && !isHung;

  // La fenêtre prend la taille demandée, autour des menus et de la barre d'état.
  useLayoutEffect(() => {
    const page = pageRef.current;
    const frame = page?.closest<HTMLElement>('[data-window-id]');
    if (!page || !frame || width === 0) return;
    const area = getWorkArea();
    useWindowsStore.getState().updateWindow(windowId, {
      size: {
        width: Math.min(area.width, frame.offsetWidth - page.offsetWidth + width),
        height: Math.min(area.height, frame.offsetHeight - page.offsetHeight + height),
      },
    });
    useWindowsStore.getState().keepWindowsInWorkArea();
  }, [windowId, width, height, menus.length, hasStatus]);

  useEffect(() => {
    const { updateWindow } = useWindowsStore.getState();
    updateWindow(windowId, { beforeClose: (proceed) => process.requestClose(proceed) });
    return () => updateWindow(windowId, { beforeClose: undefined });
  }, [windowId, process]);

  const command = (id: number) => process.send({ kind: 'command', id });
  const commands = menus.flatMap(({ items }) => items.filter((item) => item !== null));
  useWindowKeys(
    windowId,
    Object.fromEntries(commands.filter(({ shortcut, isEnabled }) => shortcut && isEnabled).map(({ id, shortcut }) => [shortcut.replace(/Suppr|Del$/, 'Delete'), () => command(id)])),
    isFree
  );
  useGameKeys(process, hasGameKeys && isActive && isFree);
  useEffect(() => {
    if (!isActive || !isFree || hasGameKeys) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || isField(event.target)) return;
      process.send({ kind: 'key', id: (event.ctrlKey ? 1 : 0) + (event.shiftKey ? 2 : 0), data: event.key });
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, isFree, hasGameKeys, process]);

  return (
    <div className={styles.program} data-hung={isHung ? '' : undefined}>
      {menus.length > 0 && (
        <MenuBar
          menus={menus.map(({ label, items }) => ({
            label,
            items: items.map((item) => item && { label: item.label, info: item.shortcut, disabled: !item.isEnabled, mark: item.isChecked && 'check', onClick: () => command(item.id) }),
          }))}
        />
      )}
      <div ref={pageRef} className={styles.page}>
        <DialogPage size={[width, height]}>
          {controls.map((control, index) => (
            <Control key={control.id} process={process} control={control} focus={focus} name={controls[index - 1]?.kind === 'label' ? controls[index - 1].text.replace(/ ?:$/, '') : undefined} />
          ))}
        </DialogPage>
      </div>
      {status && (
        <WindowStatusBar>
          {status.map((text, index) => (
            <StatusBarItem key={index}>{text}</StatusBarItem>
          ))}
        </WindowStatusBar>
      )}
      {dialogs[0] && <Question key={`${dialogs[0].type}-${dialogs[0].id}`} process={process} dialog={dialogs[0]} />}
    </div>
  );
};

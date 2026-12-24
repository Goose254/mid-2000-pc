import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConsoleFrame } from '@/apps/Administration/components/ConsoleFrame';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { Tree } from '@/apps/SystemTools/components/Tree';
import { useFsStore } from '@/common/fs';
import { tried } from '@/common/tips/triedStore';
import { systemDate } from '@/common/utils/systemClock';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import FolderIcon from '@/assets/icons/folder.svg';
import { LOG_FOLDERS, perfIcon } from '../nodes';
import { toDataLog, toReport, toWebPage } from '../report';
import { useMonitor } from '../useMonitor';
import { AddCounters } from './AddCounters';
import { LogFolder } from './LogFolder';
import { MonitorView, ToolButton } from './MonitorView';
import { DATA_TAB, PropertiesDialog, SOURCE_TAB } from './PropertiesDialog';

const CHILDREN: Record<string, readonly string[]> = { root: ['monitor', 'logs'], logs: LOG_FOLDERS };
const ICONS: Record<string, string> = { root: perfIcon('node-console'), monitor: perfIcon('node-monitor'), logs: perfIcon('node-logs') };

type Child = { kind: 'add' | 'saveAs' | 'saveData' | 'new' } | { kind: 'properties'; tab: number };

/** Console Performances (`perfmon.msc`). */
export const PerformanceMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('Performance');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const monitor = useMonitor();
  const { settings, setSettings, counters, selected, log } = monitor;
  const [node, setNode] = useState('monitor');
  const [open, setOpen] = useState(['root']);
  const [child, setChild] = useState<Child | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const close = () => setChild(null);

  const save = (path: string) => {
    const isPage = /\.html?$/i.test(path);
    const isTabbed = /\.tsv$/i.test(path);
    const content = child?.kind === 'saveData' ? toDataLog(monitor, isTabbed) : isPage ? toWebPage(monitor, t('tree.monitor')) : toReport(monitor, t, i18n.language, systemDate());
    useFsStore.getState().writeFile(path, content);
    close();
  };

  const isLive = log === null;
  const buttons: (ToolButton | null)[] = [
    { id: 'new', disabled: counters.length === 0, onClick: () => setChild({ kind: 'new' }) },
    { id: 'clear', disabled: !isLive, onClick: monitor.clear },
    null,
    { id: 'current', isPressed: isLive, onClick: () => monitor.openLog(null) },
    { id: 'log', isPressed: !isLive, onClick: () => setChild({ kind: 'properties', tab: SOURCE_TAB }) },
    null,
    { id: 'graph', isPressed: settings.display === 'graph', onClick: () => setSettings({ display: 'graph' }) },
    { id: 'histogram', isPressed: settings.display === 'histogram', onClick: () => setSettings({ display: 'histogram' }) },
    { id: 'report', isPressed: settings.display === 'report', onClick: () => setSettings({ display: 'report' }) },
    null,
    { id: 'add', disabled: !isLive, onClick: () => setChild({ kind: 'add' }) },
    { id: 'delete', disabled: !selected, onClick: () => monitor.change(counters.filter(({ key }) => key !== selected)) },
    { id: 'highlight', disabled: !selected, isPressed: monitor.isHighlighted, onClick: () => monitor.setIsHighlighted(!monitor.isHighlighted) },
    null,
    { id: 'copy', onClick: monitor.copy },
    { id: 'paste', disabled: !monitor.hasCopy || !isLive, onClick: monitor.paste },
    { id: 'properties', onClick: () => setChild({ kind: 'properties', tab: 0 }) },
    null,
    { id: 'freeze', disabled: !isLive, isPressed: isLive && !settings.isSampling, onClick: () => setSettings({ isSampling: !settings.isSampling }) },
    { id: 'update', disabled: !isLive || settings.isSampling, onClick: monitor.sample },
    { id: 'help', onClick: () => openHelp() },
  ];
  const press = (id: string) => () => {
    const button = buttons.find((other) => other?.id === id);
    if (button && !button.disabled) button.onClick();
  };
  useWindowKeys(
    windowId,
    {
      'Ctrl+E': press('new'), 'Ctrl+D': press('clear'), 'Ctrl+T': press('current'), 'Ctrl+L': press('log'), 'Ctrl+G': press('graph'), 'Ctrl+B': press('histogram'),
      'Ctrl+R': press('report'), 'Ctrl+I': press('add'), Delete: press('delete'), 'Ctrl+H': press('highlight'), 'Ctrl+C': press('copy'), 'Ctrl+V': press('paste'),
      'Ctrl+Q': press('properties'), 'Ctrl+F': press('freeze'), 'Ctrl+U': press('update'), F1: press('help'),
    },
    node === 'monitor' && child === null && message === null
  );

  const actions = [
    { label: t('menu.add'), disabled: !isLive, onClick: () => setChild({ kind: 'add' }) },
    { label: t('menu.saveAs'), onClick: () => setChild({ kind: 'saveAs' }) },
    { label: t('menu.saveData'), disabled: monitor.samples.position < 0, onClick: () => setChild({ kind: 'saveData' }) },
    null,
    { label: t('menu.properties'), onClick: () => setChild({ kind: 'properties', tab: 0 }) },
  ];

  const labelOf = (id: string) => t(`tree.${id}`);
  const tree = (
    <Tree
      nodes={['root']}
      childrenOf={(id) => [...(CHILDREN[id] ?? [])]}
      labelOf={labelOf}
      iconOf={(id) => ICONS[id] ?? FolderIcon}
      open={open}
      selected={node}
      onSelect={setNode}
      onToggle={(id) => setOpen(open.includes(id) ? open.filter((other) => other !== id) : [...open, id])}
    />
  );

  return (
    <ConsoleFrame windowId={windowId} tree={tree} actions={node === 'monitor' ? actions : []}>
      {node === 'monitor' ? (
        <MonitorView
          monitor={monitor}
          buttons={buttons}
          onOpen={() => setChild({ kind: 'properties', tab: DATA_TAB })}
          onMenu={(event) => {
            event.preventDefault();
            setMenu({ x: event.clientX, y: event.clientY });
          }}
        />
      ) : (
        <LogFolder
          id={node}
          onOpen={(id) => {
            setOpen([...new Set([...open, node])]);
            setNode(id);
          }}
        />
      )}

      {menu && (
        <ContextMenu {...menu} onClose={() => setMenu(null)}>
          {actions.map((action, index) => (action ? <MenuItem key={action.label} label={action.label} disabled={action.disabled} onClick={action.onClick} /> : <MenuSeparator key={index} />))}
        </ContextMenu>
      )}
      {child?.kind === 'add' && <AddCounters windowId={windowId} onAdd={(choices) => (monitor.add(choices) ? tried('perfmon-compteur') : setMessage(t('message.duplicate')))} onClose={close} />}
      {child?.kind === 'properties' && (
        <PropertiesDialog
          windowId={windowId}
          initialTab={child.tab}
          settings={settings}
          counters={counters}
          selected={selected}
          log={log}
          labelOf={monitor.labelOf}
          onOpenLog={monitor.openLog}
          onApply={(next, list) => {
            setSettings(next);
            monitor.change(list);
          }}
          onClose={close}
        />
      )}
      {(child?.kind === 'saveAs' || child?.kind === 'saveData') && (
        <FileDialog
          key={child.kind}
          windowId={windowId}
          mode="save"
          initialName={`${t('file.name')}.${child.kind === 'saveAs' ? 'htm' : 'csv'}`}
          filters={
            child.kind === 'saveAs'
              ? [{ label: t('file.page'), extensions: ['htm', 'html'] }, { label: t('file.report'), extensions: ['tsv'] }]
              : [{ label: t('file.csv'), extensions: ['csv'] }, { label: t('file.tsv'), extensions: ['tsv'] }]
          }
          onSelect={save}
          onClose={close}
        />
      )}
      {child?.kind === 'new' && (
        <MessageBox
          windowId={windowId}
          title={t('message.title')}
          icon="warning"
          message={t('message.new')}
          confirmLabel={tDialog('yes')}
          cancelLabel={tDialog('no')}
          onConfirm={() => {
            monitor.change([]);
            monitor.clear();
            close();
          }}
          onCancel={close}
        />
      )}
      {message && <MessageBox windowId={windowId} title={t('message.title')} icon="warning" message={message} confirmLabel={tDialog('ok')} onConfirm={() => setMessage(null)} />}
    </ConsoleFrame>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './administration.module.scss';

import { escapeHtml } from '@/apps/InternetExplorer/sites';
import { Tree } from '@/apps/SystemTools/components/Tree';
import { useAppsStore } from '@/common/stores/appsStore';
import { useComputerStore } from '@/common/stores/computerStore';
import { mediumIn, useFsStore } from '@/common/fs';
import { Device, USB_KEY } from '@/common/stores/deviceCatalog';
import { detectDevices, installedDevice, setDeviceEnabled, useDeviceProblems, useDevicesStore, useDisabledDevices } from '@/common/stores/devicesStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { usePrinting } from '@/components/organisms/Printing/usePrinting';
import DisableIcon from '@/assets/console/disable.png';
import EnableIcon from '@/assets/console/enable.png';
import PrintIcon from '@/assets/console/print.png';
import PropertiesIcon from '@/assets/console/properties.png';
import ScanIcon from '@/assets/console/scan.png';
import UninstallIcon from '@/assets/console/uninstall.png';
import UpdateIcon from '@/assets/console/update.png';
import DisabledMark from '@/assets/icons/device-disabled.svg';
import ProblemMark from '@/assets/icons/device-problem.svg';
import RootIcon from '@/assets/icons/device-computer.svg';
import ResourceIcon from '@/assets/icons/device-resources.svg';
import { driverPath } from '../devices/deviceDetails';
import { CLASS_ICONS } from '../devices/deviceIcons';
import { classNode, DEVICE_VIEWS, deviceNode, deviceTree, DeviceView, findDevice, nodeInfo, presentDevices, resourceLabel, ROOT } from '../devices/deviceTree';
import type { UpdateDriverLaunchArgs } from '../devices/launchArgs';
import { useDeviceTexts } from '../devices/useDeviceTexts';
import { ConsoleAction, ConsoleFrame, SnapInProps } from './ConsoleFrame';
import { ClassSheet, DeviceSheet } from './DeviceSheet';
import { UninstallDialog } from './UninstallDialog';

const SCAN_MS = 1400;

/** Gestionnaire de périphériques (`devmgmt.msc`) : les cartes son et réseau se désactivent pour de vrai. */
export const DeviceManager: React.FC<SnapInProps> = ({ windowId, tree }) => {
  const { t, i18n } = useTranslation('Administration');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { nameOf, classOf } = useDeviceTexts();
  const computer = useComputerStore((state) => state.name);
  const removed = useDevicesStore((state) => state.settings.removed);
  const drivers = useDevicesStore((state) => state.settings.drivers);
  const hasUsbKey = useFsStore((state) => mediumIn(state.media, 'E:') !== null);
  const disabled = useDisabledDevices();
  const problems = useDeviceProblems();
  const [view, setView] = useState<DeviceView>('type');
  const [showsHidden, setShowsHidden] = useState(false);
  // Windows déplie d'emblée ce qui ne va pas.
  const [open, setOpen] = useState<string[]>(() => [ROOT, ...Object.keys(problems).map((id) => classNode(installedDevice(findDevice(id)!, drivers).class))]);
  const [selected, setSelected] = useState(ROOT);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [dialog, setDialog] = useState<'properties' | 'disable' | 'uninstall' | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    if (!isScanning) return;
    const timer = window.setTimeout(() => {
      detectDevices();
      setIsScanning(false);
    }, SCAN_MS);
    return () => window.clearTimeout(timer);
  }, [isScanning]);

  const language = i18n.language;
  const devices = useMemo(() => presentDevices(disabled, hasUsbKey ? removed : [...removed, USB_KEY], showsHidden).map((item) => installedDevice(item, drivers)), [disabled, removed, hasUsbKey, showsHidden, drivers]);
  const nodes = useMemo(() => {
    const present = devices;
    // Arrêté, un périphérique ne prend plus de ressources.
    const shown = view === 'type' || view === 'connection' ? present : present.filter(({ id }) => !disabled.includes(id));
    const name = (device: Device) => t(`devices.names.${device.id}`, { defaultValue: device.name });
    return deviceTree(
      view,
      shown,
      (a, b) => t(`devices.class.${a}`).localeCompare(t(`devices.class.${b}`), language),
      (a, b) => name(a).localeCompare(name(b), language)
    );
  }, [view, devices, disabled, t, language]);
  const childrenOf = (id: string) => nodes[id] ?? [];

  const info = nodeInfo(selected);
  const device = info.type === 'device' ? devices.find(({ id }) => id === info.device.id) : undefined;
  const isDisabled = Boolean(device && disabled.includes(device.id));
  const canChange = Boolean(device && !device.isVital);

  const labelOf = (id: string): string => {
    const node = nodeInfo(id);
    if (node.type === 'class') return classOf(node.class);
    if (node.type === 'kind') return t(`devices.kinds.${node.kind}`);
    if (node.type === 'root') return computer;
    const name = nameOf(installedDevice(node.device, drivers));
    return node.resource ? `${resourceLabel(node.device, node.resource.kind, node.resource.value)}\u2002${name}` : name;
  };
  const iconOf = (id: string): string => {
    const node = nodeInfo(id);
    if (node.type === 'class') return CLASS_ICONS[node.class];
    if (node.type === 'kind') return ResourceIcon;
    return node.type === 'root' ? RootIcon : CLASS_ICONS[installedDevice(node.device, drivers).class];
  };
  const toggleNode = (id: string) => setOpen(open.includes(id) ? open.filter((other) => other !== id) : [...open, id]);

  const showView = (next: DeviceView) => {
    setView(next);
    setSelected(ROOT);
    // Par connexion, l'arbre s'ouvre jusqu'aux bus ; ailleurs, sur ses grandes familles.
    setOpen([ROOT, ...(next === 'connection' ? ['computer', 'acpi', 'pci'].map(deviceNode) : [])]);
  };
  const properties = () => (device || info.type === 'class') && setDialog('properties');
  const update = () => device && void useAppsStore.getState().launchApp('newdev.dll', { device: device.id } satisfies UpdateDriverLaunchArgs);
  const toggle = () => {
    if (!device) return;
    if (isDisabled) setDeviceEnabled(device.id, true);
    else setDialog('disable');
  };
  const afterRemoval = () => {
    if (device) setSelected(view === 'type' ? classNode(device.class) : ROOT);
    setDialog(null);
  };

  const printing = usePrinting({
    windowId,
    name: t('devices.report.title'),
    getHtml: () => {
      const line = (key: string, values: Record<string, string> = {}) => t(`devices.report.${key}`, { ...values, interpolation: { escapeValue: false } });
      const title = (key: string) => `******************** ${line(key)} ********************`;
      const lines = [title('summary'), '', line('windows', { version: '5.1 Service Pack 3 (Build 2600)' }), line('computer', { name: computer }), ''];
      devices.forEach((item) => {
        lines.push(title('device'), ...(disabled.includes(item.id) ? [line('disabled')] : []), line('class', { name: classOf(item.class) }), line('name', { name: nameOf(item) }));
        const resources = disabled.includes(item.id) ? [] : (item.resources ?? []);
        lines.push(...(resources.length > 0 ? [line('resources'), ...resources.map(([kind, value]) => `    ${t(`devices.ranges.${kind}`)} : ${value}`)] : [line('none')]));
        if (item.files.length > 0) lines.push(line('drivers'), ...item.files.map((file) => `    ${driverPath(file)}`));
        lines.push('');
      });
      return `<div style="font:11px 'Courier New',monospace;white-space:pre-wrap">${lines.map(escapeHtml).join('<br>')}</div>`;
    },
  });

  const toggleLabel = t(isDisabled ? 'devices.enable' : 'devices.disable');
  const scan: ConsoleAction = { label: t('devices.scan'), icon: ScanIcon, hint: t('devices.hint.scan'), onClick: () => setIsScanning(true) };
  const print: ConsoleAction = { label: t('devices.print'), icon: PrintIcon, isStandard: true, hint: t('devices.hint.print'), onClick: printing.print };
  const openSheet: ConsoleAction = { label: t('console.properties'), icon: PropertiesIcon, isStandard: true, hint: t('devices.hint.properties'), onClick: properties };
  const deviceActions: ConsoleAction[] = device
    ? [
        { label: t('devices.update'), icon: UpdateIcon, hint: t('devices.hint.update'), onClick: update },
        { label: toggleLabel, icon: isDisabled ? EnableIcon : DisableIcon, hint: t(isDisabled ? 'devices.hint.enable' : 'devices.hint.disable'), disabled: !canChange, onClick: toggle },
        { label: t('devices.uninstall'), icon: UninstallIcon, hint: t('devices.hint.uninstall'), disabled: !canChange, onClick: () => setDialog('uninstall') },
      ]
    : [];
  const hasSheet = Boolean(device) || info.type === 'class';
  const contextActions = [...deviceActions, ...(device ? [null] : []), scan, ...(hasSheet ? [null, openSheet] : [])];
  const actions = [...deviceActions, ...(device ? [null] : []), scan, null, ...(hasSheet ? [openSheet] : []), print];
  // Même ordre que `devmgr.dll` : l'analyse d'abord, puis ce qui touche au périphérique choisi.
  const [updateTool, toggleTool, uninstallTool] = deviceActions;
  const tools = [scan, ...(device ? [null, updateTool, uninstallTool, toggleTool] : [])];
  const views = [
    ...DEVICE_VIEWS.map((name) => ({ label: t(`devices.views.${name}`), mark: view === name && ('bullet' as const), onClick: () => showView(name) })),
    null,
    { label: t('devices.views.hidden'), mark: showsHidden && ('check' as const), onClick: () => setShowsHidden(!showsHidden) },
  ];

  if (printing.view) return <>{printing.view}</>;
  return (
    <ConsoleFrame windowId={windowId} tree={tree} actions={actions} tools={tools} views={views}>
      <div
        className={styles.devices}
        aria-busy={isScanning}
        onDoubleClick={({ target }) => {
          // Un nœud qui a des enfants se déplie ; un périphérique montre ses propriétés.
          if ((target as HTMLElement).closest('[data-selected]') && device && childrenOf(selected).length === 0) properties();
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || !device) return;
          event.preventDefault();
          properties();
        }}
        onContextMenu={(event) => {
          event.preventDefault();
          setMenu({ x: event.clientX, y: event.clientY });
        }}
        onMouseDown={({ button, target }) => {
          // Le bouton droit choisit aussi ce qu'il désigne.
          if (button === 2) (target as HTMLElement).closest('[data-selected]')?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        }}
      >
        <Tree
          nodes={[ROOT]}
          childrenOf={childrenOf}
          labelOf={labelOf}
          iconOf={iconOf}
          overlayOf={(id) => {
            const node = nodeInfo(id);
            const problem = node.type === 'device' && problems[node.device.id];
            if (!problem) return undefined;
            return problem === 22 ? DisabledMark : ProblemMark;
          }}
          open={open}
          selected={selected}
          onSelect={setSelected}
          onToggle={toggleNode}
        />
      </div>

      {menu && (
        <ContextMenu {...menu} onClose={() => setMenu(null)}>
          {contextActions.map((action, index) =>
            action ? <MenuItem key={action.label} label={action.label} disabled={action.disabled} primary={action === openSheet} onClick={action.onClick} /> : <MenuSeparator key={index} />
          )}
        </ContextMenu>
      )}
      {isScanning && (
        <Dialog windowId={windowId} title={t('devices.title')} hasClose={false} onClose={() => undefined}>
          <div className={styles.scan}>{t('devices.scanning')}</div>
        </Dialog>
      )}
      {dialog === 'disable' && device && (
        <MessageBox
          windowId={windowId}
          title={nameOf(device)}
          icon="warning"
          message={t('devices.confirmDisable')}
          confirmLabel={tDialog('yes')}
          onConfirm={() => {
            setDeviceEnabled(device.id, false);
            setDialog(null);
          }}
          cancelLabel={tDialog('no')}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog === 'uninstall' && device && <UninstallDialog windowId={windowId} device={device} onRemoved={afterRemoval} onClose={() => setDialog(null)} />}
      {dialog === 'properties' && device && (
        <DeviceSheet windowId={windowId} device={device} onUpdate={update} onRemoved={afterRemoval} onClose={() => setDialog(null)} />
      )}
      {dialog === 'properties' && info.type === 'class' && <ClassSheet windowId={windowId} name={info.class} onClose={() => setDialog(null)} />}
      {printing.dialogs}
    </ConsoleFrame>
  );
};

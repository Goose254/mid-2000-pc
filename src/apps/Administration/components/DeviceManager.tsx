import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './administration.module.scss';

import { Tree } from '@/apps/SystemTools/components/Tree';
import { useComputerStore } from '@/common/stores/computerStore';
import { DeviceClass, DEVICES, setDeviceEnabled, useDevicesStore } from '@/common/stores/devicesStore';
import { useNetworkStore } from '@/common/stores/networkStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { Select } from '@/components/atoms/Select/Select';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import AudioIcon from '@/assets/icons/device-audio.svg';
import DiskIcon from '@/assets/icons/device-disk.svg';
import DisplayIcon from '@/assets/icons/device-display.svg';
import KeyboardIcon from '@/assets/icons/device-keyboard.svg';
import MouseIcon from '@/assets/icons/device-mouse.svg';
import NetworkIcon from '@/assets/icons/device-network.svg';
import OpticalIcon from '@/assets/icons/device-optical.svg';
import ProcessorIcon from '@/assets/icons/device-processor.svg';
import UsbIcon from '@/assets/icons/device-usb.svg';
import DisableIcon from '@/assets/icons/device-disabled.svg';
import ScanIcon from '@/assets/icons/device-manager.svg';
import PropertiesIcon from '@/assets/icons/task-properties.svg';
import ComputerIcon from '@/assets/windows-icons/mycomputer-16.png';
import { ConsoleFrame, SnapInProps } from './ConsoleFrame';

const CLASS_ICONS: Record<DeviceClass, string> = {
  network: NetworkIcon,
  display: DisplayIcon,
  keyboards: KeyboardIcon,
  optical: OpticalIcon,
  disks: DiskIcon,
  monitors: DisplayIcon,
  processors: ProcessorIcon,
  mice: MouseIcon,
  audio: AudioIcon,
  usb: UsbIcon,
};
const ROOT = 'computer';
const SCAN_MS = 1400;

/** Gestionnaire de périphériques (`devmgmt.msc`) : les cartes son et réseau se désactivent pour de vrai. */
export const DeviceManager: React.FC<SnapInProps> = ({ windowId, tree }) => {
  const { t, i18n } = useTranslation('Administration');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const computer = useComputerStore((state) => state.name);
  const disabled = useDevicesStore((state) => state.settings.disabled);
  const isLanEnabled = useNetworkStore((state) => state.settings.isLanEnabled);
  const [open, setOpen] = useState<string[]>([ROOT]);
  const [selected, setSelected] = useState(ROOT);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [dialog, setDialog] = useState<'properties' | 'disable' | null>(null);
  const [usage, setUsage] = useState<'on' | 'off'>('on');
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    if (!isScanning) return;
    const timer = window.setTimeout(() => setIsScanning(false), SCAN_MS);
    return () => window.clearTimeout(timer);
  }, [isScanning]);

  const classes = (Object.keys(CLASS_ICONS) as DeviceClass[]).sort((a, b) => t(`devices.class.${a}`).localeCompare(t(`devices.class.${b}`), i18n.language));
  const device = DEVICES.find(({ id }) => id === selected);
  const isDisabled = (id: string) => (id === 'nic' ? !isLanEnabled : disabled.includes(id));
  const canDisable = Boolean(device && !device.isVital);
  const openProperties = () => {
    if (!device) return;
    setUsage(isDisabled(device.id) ? 'off' : 'on');
    setDialog('properties');
  };
  const toggle = () => {
    if (!device) return;
    if (isDisabled(device.id)) setDeviceEnabled(device.id, true);
    else setDialog('disable');
  };

  const actions = [
    { label: t(device && isDisabled(device.id) ? 'devices.enable' : 'devices.disable'), icon: DisableIcon, disabled: !canDisable, onClick: toggle },
    { label: t('devices.scan'), icon: ScanIcon, onClick: () => setIsScanning(true) },
    null,
    { label: t('console.properties'), icon: PropertiesIcon, disabled: !device, onClick: openProperties },
  ];

  return (
    <ConsoleFrame windowId={windowId} tree={tree} actions={actions}>
      <div
        className={styles.devices}
        aria-busy={isScanning}
        onDoubleClick={openProperties}
        onContextMenu={(event) => {
          event.preventDefault();
          setMenu({ x: event.clientX, y: event.clientY });
        }}
        onMouseDown={({ button, target }) => {
          // Le bouton droit choisit aussi ce qu'il désigne.
          if (button === 2) (target as HTMLElement).closest('[data-selected]')?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        }}
      >
        {!isScanning && (
          <Tree
            nodes={[ROOT]}
            childrenOf={(id) => (id === ROOT ? classes : DEVICES.filter((other) => other.class === id).map((other) => other.id))}
            labelOf={(id) => (id === ROOT ? computer : (DEVICES.find((other) => other.id === id)?.name ?? t(`devices.class.${id}`)))}
            iconOf={(id) => {
              if (id === ROOT) return ComputerIcon;
              if (isDisabled(id)) return DisableIcon;
              return CLASS_ICONS[DEVICES.find((other) => other.id === id)?.class ?? (id as DeviceClass)];
            }}
            open={open}
            selected={selected}
            onSelect={setSelected}
            onToggle={(id) => setOpen(open.includes(id) ? open.filter((other) => other !== id) : [...open, id])}
          />
        )}
      </div>

      {menu && (
        <ContextMenu {...menu} onClose={() => setMenu(null)}>
          {actions.map((action, index) =>
            action ? <MenuItem key={action.label} label={action.label} disabled={action.disabled} primary={index === actions.length - 1} onClick={action.onClick} /> : <MenuSeparator key={index} />
          )}
        </ContextMenu>
      )}
      {dialog === 'disable' && device && (
        <MessageBox
          windowId={windowId}
          title={device.name}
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
      {dialog === 'properties' && device && (
        <FormDialog
          windowId={windowId}
          title={t('devices.propertiesTitle', { name: device.name })}
          onSubmit={() => !device.isVital && setDeviceEnabled(device.id, usage === 'on')}
          onClose={() => setDialog(null)}
        >
          <div className={styles.deviceName}>
            <img src={CLASS_ICONS[device.class]} alt="" />
            {device.name}
          </div>
          <dl className={styles.properties}>
            <dt>{t('devices.type')}</dt>
            <dd>{t(`devices.class.${device.class}`)}</dd>
            <dt>{t('devices.maker')}</dt>
            <dd>{device.maker}</dd>
          </dl>
          <fieldset className={styles.status}>
            <legend>{t('devices.status')}</legend>
            {t(isDisabled(device.id) ? 'devices.isDisabled' : 'devices.works')}
          </fieldset>
          <label className={styles.usage}>
            {t('devices.usage')}
            <Select value={usage} disabled={device.isVital} onChange={({ target }) => setUsage(target.value as 'on' | 'off')}>
              <option value="on">{t('devices.useOn')}</option>
              <option value="off">{t('devices.useOff')}</option>
            </Select>
          </label>
        </FormDialog>
      )}
    </ConsoleFrame>
  );
};

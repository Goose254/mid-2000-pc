import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './drives.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import UsbIcon from '@/assets/icons/device-usb.png';
import DiskIcon from '@/assets/icons/device-disk.png';
import VolumeIcon from '@/assets/icons/removable-drive.svg';
import SafeRemovalIcon from '@/assets/icons/safe-removal.svg';
import { mediumIn, useFsStore } from '@/common/fs';
import { useAppsStore } from '@/common/stores/appsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { removeSafely } from '../actions';

interface Device {
  id: 'controller' | 'disk' | 'volume';
  icon: string;
}
const DEVICES: Device[] = [{ id: 'controller', icon: UsbIcon }, { id: 'disk', icon: DiskIcon }, { id: 'volume', icon: VolumeIcon }];

const DeviceList: React.FC<{ label: string; devices: Device[]; selected?: string; onSelect?: (id: Device['id']) => void }> = ({ label, devices, selected, onSelect }) => {
  const { t } = useTranslation('Drives', { keyPrefix: 'usb' });
  return (
    <div role="listbox" aria-label={label} tabIndex={0} className={styles.devices}>
      {devices.map(({ id, icon }, index) => (
        <div
          key={id}
          role="option"
          aria-selected={id === selected}
          className={styles.device}
          style={{ paddingLeft: 4 + index * 19 }}
          onClick={() => onSelect?.(id)}
        >
          <img src={icon} alt="" />
          <span>{t(id)}</span>
        </div>
      ))}
    </div>
  );
};

/** « Supprimer le périphérique en toute sécurité » (`hotplug.dll`). */
export const SafeRemovalWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Drives', { keyPrefix: 'usb' });
  const isPlugged = useFsStore((state) => mediumIn(state.media, 'E:') !== null);
  const [selected, setSelected] = useState<Device['id']>('controller');
  const [showsAll, setShowsAll] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const devices = isPlugged ? (showsAll ? DEVICES : DEVICES.slice(0, 1)) : [];
  const close = () => useWindowsStore.getState().closeWindow(windowId);
  return (
    <DialogPage isDialog size={[417, 398]}>
      <At box={[10, 16, 32, 32]}><img src={SafeRemovalIcon} width={32} height={32} alt="" /></At>
      <At box={[54, 20, 351, 39]}>{t('help')}</At>
      <At box={[10, 68, 372]}>{t('devices')}</At>
      <At box={[10, 84, 396, 166]}><DeviceList label={t('devices')} devices={devices} selected={selected} onSelect={setSelected} /></At>
      <At box={[10, 254, 396, 26]}>{isPlugged && t('where', { name: t(selected) })}</At>
      <At box={[237, 289, 82, 23]}><Button disabled={!isPlugged} onClick={() => void useAppsStore.getState().launchApp('devmgmt.msc')}>{t('properties')}</Button></At>
      <At box={[324, 289, 82, 23]}><Button disabled={!isPlugged} data-autofocus="" onClick={() => setIsStopping(true)}>{t('stop')}</Button></At>
      <At box={[10, 325, 396, 2]} className={styles.rule} />
      <At box={[10, 362, 230, 16]}><Checkbox label={t('showAll')} checked={showsAll} onChange={({ target }) => setShowsAll(target.checked)} /></At>
      <At box={[324, 364, 82, 23]}><Button onClick={close}>{t('close')}</Button></At>
      {isStopping && (
        <PageDialog
          windowId={windowId}
          title={t('stopTitle')}
          size={[384, 240]}
          ok={[216, 206]}
          cancel={[297, 206]}
          onSubmit={removeSafely}
          onClose={() => setIsStopping(false)}
        >
          <At box={[10, 10, 362]}>{t('stopConfirm')}</At>
          <At box={[10, 34, 360]}>{t('stopHelp')}</At>
          <At box={[12, 73, 360, 127]}><DeviceList label={t('stopTitle')} devices={DEVICES} /></At>
        </PageDialog>
      )}
    </DialogPage>
  );
};


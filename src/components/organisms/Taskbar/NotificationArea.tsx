import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useAppsStore } from '@/common/stores/appsStore';
import { useLanStatus, useNetworkStore } from '@/common/stores/networkStore';
import { usePowerStore } from '@/common/stores/powerStore';
import { isAtRisk, useSecurityStore } from '@/common/stores/securityStore';
import { usePrintJobs } from '@/common/printing/printJobs';
import { useInputStore } from '@/common/stores/inputStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import type { ExplorerLaunchArgs } from '@/apps/Explorer/locations';
import NetworkIcon from '@/assets/icons/tray-network.png';
import NetworkOffIcon from '@/assets/icons/tray-network-off.png';
import ShieldIcon from '@/assets/icons/shield-red.svg';
import PowerIcon from '@/assets/icons/power.svg';
import PrinterIcon from '@/assets/icons/printer.svg';
import KeyboardIcon from '@/assets/icons/keyboard.svg';
import SafeRemovalIcon from '@/assets/icons/safe-removal.svg';
import { removeSafely } from '@/apps/Drives/actions';
import { mediumIn, useFsStore } from '@/common/fs';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { TrayIcon } from './TrayIcon';

/** Icônes du système dans la zone de notification : sécurité, touches rémanentes, alimentation, réseau. */
export const NotificationArea: React.FC = () => {
  const { t } = useTranslation('common', { keyPrefix: 'tray' });
  const security = useSecurityStore((state) => state.settings);
  const network = useNetworkStore((state) => state.settings);
  const showsPower = usePowerStore((state) => state.settings.showTrayIcon);
  const hasStickyKeys = useInputStore((state) => state.settings.stickyKeys);
  const jobs = usePrintJobs((state) => state.jobs);
  const status = useLanStatus();
  const { t: tDrives } = useTranslation('Drives');
  const hasUsbKey = useFsStore((state) => mediumIn(state.media, 'E:') !== null);
  const [removalMenu, setRemovalMenu] = useState<{ x: number; y: number } | null>(null);
  const { launchApp } = useAppsStore.getState();
  const open = (appId: string) => () => void launchApp(appId);
  const openQueues = () => new Set(jobs.map(({ printerId }) => printerId)).forEach((printerId) => void launchApp('prnqueue.exe', { printerId }));
  const openPrinters = () => void launchApp('explorer.exe', { location: { kind: 'system', place: 'printers' } } satisfies ExplorerLaunchArgs);
  const openConnections = () => void launchApp('explorer.exe', { location: { kind: 'system', place: 'network' } } satisfies ExplorerLaunchArgs);

  return (
    <>
      {jobs.length > 0 && (
        <TrayIcon
          id="printing"
          icon={PrinterIcon}
          title={t('printing', { count: jobs.length, owner: jobs[0].owner })}
          onOpen={openQueues}
          menu={
            <>
              <MenuItem label={t('openPrinters')} primary onClick={openQueues} />
              <MenuItem label={t('printersFolder')} onClick={openPrinters} />
            </>
          }
        />
      )}
      {isAtRisk(security) && (
        <TrayIcon
          id="security"
          icon={ShieldIcon}
          title={t('atRisk')}
          onOpen={open('wscui.cpl')}
          menu={<MenuItem label={t('openSecurity')} primary onClick={open('wscui.cpl')} />}
        />
      )}
      {hasUsbKey && (
        <TrayIcon
          id="safeRemoval"
          icon={SafeRemovalIcon}
          title={tDrives('usb.tray')}
          onOpen={open('hotplug.dll')}
          onClick={(position) => setRemovalMenu(position)}
          menu={<MenuItem label={tDrives('usb.tray')} primary onClick={open('hotplug.dll')} />}
        />
      )}
      {hasUsbKey && removalMenu && (
        <ContextMenu {...removalMenu} onClose={() => setRemovalMenu(null)}>
          <MenuItem label={tDrives('usb.trayRemove', { name: tDrives('usb.name') })} onClick={removeSafely} />
        </ContextMenu>
      )}
      {hasStickyKeys && <TrayIcon id="stickyKeys" icon={KeyboardIcon} title={t('stickyKeys')} onOpen={open('access.cpl')} />}
      {showsPower && (
        <TrayIcon
          id="power"
          icon={PowerIcon}
          title={t('power')}
          onOpen={open('powercfg.cpl')}
          menu={<MenuItem label={t('adjustPower')} primary onClick={open('powercfg.cpl')} />}
        />
      )}
      {network.showTrayIcon && network.isLanEnabled && (
        <TrayIcon
          id="network"
          icon={status === 'connected' ? NetworkIcon : NetworkOffIcon}
          title={t(`lan.${status}`)}
          onOpen={open('ncstatus.exe')}
          menu={
            <>
              <MenuItem label={t('networkStatus')} primary onClick={open('ncstatus.exe')} />
              <MenuItem label={t('firewall')} onClick={open('firewall.cpl')} />
              <MenuItem label={t('openConnections')} onClick={openConnections} />
            </>
          }
        />
      )}
    </>
  );
};

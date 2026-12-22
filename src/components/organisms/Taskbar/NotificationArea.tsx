import React from 'react';
import { useTranslation } from 'react-i18next';

import { useAppsStore } from '@/common/stores/appsStore';
import { useLanStatus, useNetworkStore } from '@/common/stores/networkStore';
import { usePowerStore } from '@/common/stores/powerStore';
import { isAtRisk, useSecurityStore } from '@/common/stores/securityStore';
import { useInputStore } from '@/common/stores/inputStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import type { ExplorerLaunchArgs } from '@/apps/Explorer/locations';
import NetworkIcon from '@/assets/icons/tray-network.png';
import NetworkOffIcon from '@/assets/icons/tray-network-off.png';
import ShieldIcon from '@/assets/icons/shield-red.svg';
import PowerIcon from '@/assets/icons/power.svg';
import KeyboardIcon from '@/assets/icons/keyboard.svg';
import { TrayIcon } from './TrayIcon';

/** Icônes du système dans la zone de notification : sécurité, touches rémanentes, alimentation, réseau. */
export const NotificationArea: React.FC = () => {
  const { t } = useTranslation('common', { keyPrefix: 'tray' });
  const security = useSecurityStore((state) => state.settings);
  const network = useNetworkStore((state) => state.settings);
  const showsPower = usePowerStore((state) => state.settings.showTrayIcon);
  const hasStickyKeys = useInputStore((state) => state.settings.stickyKeys);
  const status = useLanStatus();
  const { launchApp } = useAppsStore.getState();
  const open = (appId: string) => () => void launchApp(appId);
  const openConnections = () => void launchApp('explorer.exe', { location: { kind: 'system', place: 'network' } } satisfies ExplorerLaunchArgs);

  return (
    <>
      {isAtRisk(security) && (
        <TrayIcon
          id="security"
          icon={ShieldIcon}
          title={t('atRisk')}
          onOpen={open('wscui.cpl')}
          menu={<MenuItem label={t('openSecurity')} primary onClick={open('wscui.cpl')} />}
        />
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

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useAppsStore } from '@/common/stores/appsStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { TrayIcon } from '@/components/organisms/Taskbar/TrayIcon';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import DialerIcon from '@/assets/phone-dialer/dialer.png';
import ActiveIcon from '@/assets/phone-dialer/tray-active.png';
import WaitingIcon from '@/assets/phone-dialer/tray-waiting.png';
import { isCallActive, useCallStore } from '../callStore';
import { useDialerStore, type Entry } from '../settings';
import { showCall } from '../showCall';
import { DialDialog } from './DialDialog';

interface DialerTrayProps {
  windowId: string;
  pid: string;
  onOpen?: () => void;
}

/** Icône près de l'horloge : « en attente d'un appel », ou « appel en cours ». */
export const DialerTray: React.FC<DialerTrayProps> = ({ pid, onOpen = () => {} }) => {
  const { t } = useTranslation('PhoneDialer');
  const { speedDial, redial } = useDialerStore((state) => state.settings);
  const isActive = useCallStore((state) => isCallActive(state.call));
  const [open, setOpen] = useState<'dial' | 'about' | null>(null);
  const dial = (entry: Entry) => {
    setOpen(null);
    useCallStore.getState().dial(entry);
    showCall(pid);
  };
  const entries = (list: Entry[]) => (
    <FloatingMenu>
      {list.length === 0 && <MenuItem label={t('emptyList')} disabled />}
      {list.map((entry, index) => (
        <MenuItem key={index} label={entry.name} onClick={() => dial(entry)} />
      ))}
    </FloatingMenu>
  );
  return (
    <>
      <TrayIcon
        id="dialer"
        icon={isActive ? ActiveIcon : WaitingIcon}
        title={t(isActive ? 'tray.active' : 'tray.waiting')}
        onOpen={onOpen}
        menu={
          <>
            <MenuItem label={t('tray.open')} primary onClick={onOpen} />
            <MenuSeparator />
            <MenuItem label={t('menu.dial')} onClick={() => setOpen('dial')} />
            <MenuItem label={t('menu.redial')}>{entries(redial)}</MenuItem>
            <MenuItem label={t('menu.speedDial')}>{entries(speedDial)}</MenuItem>
            <MenuSeparator />
            <MenuItem label={t('tray.about')} onClick={() => setOpen('about')} />
            <MenuItem label={t('menu.quit')} onClick={() => useAppsStore.getState().killInstance(pid)} />
          </>
        }
      />
      {open === 'dial' && <DialDialog onDial={dial} onClose={() => setOpen(null)} />}
      {open === 'about' && <AboutDialog title={t('aboutTitle')} program={t('title')} icon={DialerIcon} onClose={() => setOpen(null)} />}
    </>
  );
};

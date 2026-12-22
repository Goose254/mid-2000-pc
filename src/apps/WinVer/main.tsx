import React from 'react';
import styles from './winver.module.scss';

import { SHEET_WINDOW, singleWindowApp, SingleWindowProps } from '@/apps/singleWindowApp';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { AboutContent } from '@/components/organisms/Dialog/AboutContent';
import { COMPUTER, locationIcon } from '@/apps/Explorer/model';

const WinVerWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const close = () => useWindowsStore.getState().requestCloseWindow(windowId);
  return (
    <div className={styles.about} onKeyDown={(event) => event.key === 'Escape' && close()}>
      <AboutContent program="Microsoft® Windows" icon={locationIcon(COMPUTER, 32)} onClose={close} />
    </div>
  );
};

/** « À propos de Windows » (`winver.exe`). */
export const WinVerApp = singleWindowApp(WinVerWindow, { ...SHEET_WINDOW, taskbarButton: false });

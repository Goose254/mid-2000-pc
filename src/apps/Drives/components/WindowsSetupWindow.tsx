import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './drives.module.scss';

import type { AddRemoveLaunchArgs } from '@/apps/AddRemovePrograms/main';
import type { ExplorerLaunchArgs } from '@/apps/Explorer/locations';
import { openPath } from '@/apps/openPath';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import BottomPicture from '@/assets/drives/welcome-bottom.png';
import LeftPicture from '@/assets/drives/welcome-left.png';
import TopPicture from '@/assets/drives/welcome-top.png';
import BackButton from '@/assets/drives/button-back.png';
import ExitButton from '@/assets/drives/button-exit.png';
import GoButton from '@/assets/drives/button-go.png';
import LinkButton from '@/assets/drives/button-link.png';
import { useAppsStore } from '@/common/stores/appsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';

const picture = (source: string): React.CSSProperties => ({ backgroundImage: `url("${source}")` });

const TaskButton: React.FC<{ face: string; label: string; onClick: () => void }> = ({ face, label, onClick }) => (
  <button type="button" className={styles.welcomeButton} onClick={onClick}>
    <i style={picture(face)} />
    <span>{label}</span>
  </button>
);

/** Accueil du CD de Windows XP (`SETUP.EXE`), avec les images et les textes du disque. */
export const WindowsSetupWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Drives', { keyPrefix: 'setup' });
  const [page, setPage] = useState<'home' | 'tasks' | 'compatibility'>('home');
  const [message, setMessage] = useState<string | null>(null);
  const { launchApp } = useAppsStore.getState();
  const browse = () => void launchApp('explorer.exe', { location: { kind: 'folder', path: 'D:\\' } } satisfies ExplorerLaunchArgs);
  const task = (key: string, onClick: () => void, face = GoButton) => <TaskButton key={key} face={face} label={t(key)} onClick={onClick} />;
  return (
    <div className={styles.welcome}>
      <div className={styles.welcomeTop} style={picture(TopPicture)} />
      <div className={styles.welcomeBody} style={picture(LeftPicture)}>
        <div className={styles.welcomeTitle}>
          <h1>{t('welcome')}</h1>
        </div>
        <div className={styles.welcomeTasks}>
          <h2>{t('question')}</h2>
          {page === 'home' && [
            task('install', () => setMessage(t('alreadyInstalled'))),
            task('components', () => void launchApp('appwiz.cpl', { pane: 'components' } satisfies AddRemoveLaunchArgs)),
            task('tasks', () => setPage('tasks'), LinkButton),
            task('compatibility', () => setPage('compatibility'), LinkButton),
          ]}
          {page === 'tasks' && [
            task('remoteDesktop', () => void launchApp('mstsc.exe')),
            task('browse', browse),
            task('notes', () => void openPath('D:\\LISEZMOI.HTM')),
          ]}
          {page === 'compatibility' && [task('check', () => setMessage(t('compatible'))), task('notes', () => void openPath('D:\\LISEZMOI.HTM'))]}
        </div>
      </div>
      <div className={styles.welcomeBottom} style={picture(BottomPicture)}>
        {page !== 'home' && <TaskButton face={BackButton} label={t('back')} onClick={() => setPage('home')} />}
        <TaskButton face={ExitButton} label={t('exit')} onClick={() => useWindowsStore.getState().closeWindow(windowId)} />
      </div>
      {message && <MessageBox windowId={windowId} title={t('welcome')} icon="info" message={message} confirmLabel="OK" onConfirm={() => setMessage(null)} />}
    </div>
  );
};

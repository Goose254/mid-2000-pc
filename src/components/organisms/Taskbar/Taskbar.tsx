import React, { useEffect, useRef, useState } from 'react';
import StartButtonLogo from '../../../assets/start-button-logo.png';
import styles from './Taskbar.module.scss';
import { systemDate } from '@/common/utils/systemClock';
import { StartMenu } from '../StartMenu/StartMenu';
import { ErrorBoundary } from '../ErrorBoundary/ErrorBoundary';
import { TaskbarButton } from '../../atoms/TaskbarButton/TaskbarButton';
import { selectTaskbarWindows, useWindowsStore } from '@/common/stores/windowsStore';
import { useStartMenuStore } from '@/common/stores/startMenuStore';
import { useTaskbarStore } from '@/common/stores/taskbarStore';
import { useTranslation } from 'react-i18next';

export const Taskbar: React.FC = () => {
  const { t, i18n } = useTranslation('common', { keyPrefix: 'taskbar' });
  const [date, setDate] = useState(systemDate);
  const startButtonRef = useRef<HTMLButtonElement | null>(null);

  const toggleStartMenu = useStartMenuStore((state) => state.toggleStartMenu);
  const isStartMenuVisible = useStartMenuStore((state) => state.isStartMenuVisible);
  const windows = useWindowsStore((state) => state.windows);
  const toolIcons = useTaskbarStore((state) => state.toolIcons);

  useEffect(() => {
    const dateTimer = setInterval(() => setDate(systemDate()), 1000);
    return () => clearInterval(dateTimer);
  }, []);

  return (
    <div className={styles.taskbar}>
      {isStartMenuVisible && <StartMenu triggerRef={startButtonRef} />}

      <button
        ref={startButtonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isStartMenuVisible}
        className={`${styles.startButton} ${isStartMenuVisible ? styles.active : ''}`}
        onClick={toggleStartMenu}
      >
        <img src={StartButtonLogo} alt="" />
        {t('start')}
      </button>

      <div className={styles.taskbarWindowButtons}>
        {selectTaskbarWindows(windows).map((win) => (
          <TaskbarButton key={win.id} linkedWindow={win} />
        ))}
      </div>

      <div className={styles.taskbarTools}>
        {toolIcons.map(({ appPid, icon }) => (
          <ErrorBoundary key={appPid}>{icon}</ErrorBoundary>
        ))}
        <span title={new Intl.DateTimeFormat(i18n.language, { dateStyle: 'full' }).format(date)}>
          {new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(date)}
        </span>
      </div>
    </div>
  );
};

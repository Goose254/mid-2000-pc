import React, { useEffect, useRef, useState } from 'react';
import StartButtonLogo from '../../../assets/start-button-logo.png';
import styles from './Taskbar.module.scss';
import { StartMenu } from '../StartMenu/StartMenu';
import { ErrorBoundary } from '../ErrorBoundary/ErrorBoundary';
import { TaskbarButton } from '../../atoms/TaskbarButton/TaskbarButton';
import { selectTaskbarWindows, useWindowsStore } from '@/common/stores/windowsStore';
import { useStartMenuStore } from '@/common/stores/startMenuStore';
import { useTaskbarStore } from '@/common/stores/taskbarStore';
import { useTranslation } from 'react-i18next';

export const Taskbar: React.FC = () => {
  const { t, i18n } = useTranslation('common', { keyPrefix: 'taskbar' })
  const [date, setDate] = useState<Date>(new Date());
  const startMenuRef = useRef<HTMLDivElement | null>(null);
  const startButtonRef = useRef<HTMLButtonElement | null>(null);

  const toggleStartMenu = useStartMenuStore((state) => state.toggleStartMenu);
  const isStartMenuVisible = useStartMenuStore((state) => state.isStartMenuVisible);
  
  const windows = useWindowsStore((state) => state.windows);

  const toolIcons = useTaskbarStore((state) => state.toolIcons)

  useEffect(() => {
    const dateTimer = setInterval(() => setDate(new Date()), 1000);

    const handleClickOutsideStartMenu = (e: MouseEvent) => {
      if (
        startMenuRef.current && !startMenuRef.current.contains(e.target as Node) &&
        startButtonRef.current && !startButtonRef.current.contains(e.target as Node)
      ) {
        toggleStartMenu();
      }
    };

    document.addEventListener('mousedown', handleClickOutsideStartMenu);

    return () => {
      document.removeEventListener('mousedown', handleClickOutsideStartMenu);
      clearInterval(dateTimer);
    };
  }, [startMenuRef, startButtonRef, toggleStartMenu]);

  return (
    <div className={styles.taskbar}>
      <StartMenu ref={startMenuRef} isVisible={isStartMenuVisible} />

      <button
        ref={startButtonRef}
        className={`${styles.startButton} ${isStartMenuVisible ? styles.active : ''}`}
        onClick={() => toggleStartMenu()}
      >
        <img src={StartButtonLogo} />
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
        {new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(date)}
      </div>
    </div>
  );
};

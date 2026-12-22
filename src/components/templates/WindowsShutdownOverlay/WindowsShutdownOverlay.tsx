import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './WindowsShutdownOverlay.module.scss';
import StandbyComputerIcon from '../../../assets/windows-icons/shell32.dll_14_26-9.png';
import ShutdownComputerIcon from '../../../assets/windows-icons/shell32.dll_14_28-9.png';
import RestartComputerIcon from '../../../assets/windows-icons/shell32.dll_14_27-9.png';
import LogoffIcon from '../../../assets/windows-icons/shell32.dll_14_45-10.png';
import SwitchUserIcon from '../../../assets/windows-icons/nusrmgr.cpl_14_200-7.png';
import { Button } from '../../atoms/Button/Button';
import { useOverlaysStore } from '@/common/stores/overlaysStore';
import { usePowerStore } from '@/common/stores/powerStore';
import { useSystemStore } from '@/common/stores/systemStore';

interface ActionProps {
  icon: string;
  label: string;
  disabled?: boolean;
  autoFocus?: boolean;
  onClick?: () => void;
}

const Action: React.FC<ActionProps> = ({ icon, label, ...button }) => (
  <button type="button" className={styles['shutdown-overlay-element']} {...button}>
    <span className={styles['shutdown-overlay-icon']}>
      <img src={icon} alt="" />
      <span
        className={styles['shutdown-overlay-icon-overlay']}
        style={{ '--icon-image': `url(${icon})` } as React.CSSProperties}
      />
    </span>
    <span className={styles['shutdown-overlay-icon-label']}>{label}</span>
  </button>
);

/**
 * « Arrêter l'ordinateur » et « Fermer la session Windows » : le bureau se
 * grise derrière la boîte.
 */
export const WindowsShutdownOverlay: React.FC<{ dialog: 'shutdown' | 'logoff' }> = ({ dialog }) => {
  const { t } = useTranslation();
  const [isFaded, setIsFaded] = useState(false);
  /** MAJ enfoncée : « Mettre en veille » devient « Mettre en veille prolongée ». */
  const [isShift, setIsShift] = useState(false);
  const canHibernate = usePowerStore((state) => state.settings.hibernation) && isShift;
  const boxRef = useRef<HTMLDivElement>(null);
  const close = () => useOverlaysStore.getState().setPowerDialog(null);
  const { requestLogoff, requestShutdown, requestRestart, setStandby, lock } = useSystemStore.getState();
  const title = t(dialog === 'logoff' ? 'shutdown.logOffTitle' : 'shutdown.title');

  const choose = (request: () => void) => () => {
    close();
    request();
  };

  useEffect(() => {
    const timer = setTimeout(() => setIsFaded(true), 500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const update = ({ shiftKey }: KeyboardEvent) => setIsShift(shiftKey);
    window.addEventListener('keydown', update, true);
    window.addEventListener('keyup', update, true);
    return () => {
      window.removeEventListener('keydown', update, true);
      window.removeEventListener('keyup', update, true);
    };
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    event.stopPropagation();
    if (event.key === 'Escape') close();

    // Tab et les flèches tournent entre les boutons de la boîte.
    const step = { Tab: event.shiftKey ? -1 : 1, ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const buttons = [...(boxRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    buttons[(index + step + buttons.length) % buttons.length]?.focus();
  };

  return (
    <div
      className={`${styles['shutdown-overlay-container']} ${isFaded ? styles.faded : ''}`}
      data-popup=""
      onKeyDown={handleKeyDown}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={styles['shutdown-overlay-window']}
      >
        <div className={styles['shutdown-overlay-window-title']}>{title}</div>
        <div className={styles['shutdown-overlay-window-content']}>
          <div className={styles['shutdown-overlay-top-separator']}></div>
          {dialog === 'logoff' ? (
            <>
              <Action icon={SwitchUserIcon} label={t('shutdown.switchUser')} onClick={choose(lock)} />
              <Action icon={LogoffIcon} label={t('shutdown.logOff')} autoFocus onClick={choose(requestLogoff)} />
            </>
          ) : (
            <>
              <Action icon={StandbyComputerIcon} label={t(canHibernate ? 'shutdown.hibernate' : 'shutdown.standby')} onClick={choose(() => setStandby(true, canHibernate))} />
              <Action icon={ShutdownComputerIcon} label={t('shutdown.turnOff')} autoFocus onClick={choose(requestShutdown)} />
              <Action icon={RestartComputerIcon} label={t('shutdown.restart')} onClick={choose(requestRestart)} />
            </>
          )}
        </div>
        <Button className={styles['shutdown-overlay-cancel-button']} size="small" onClick={close}>
          {t('dialog.cancel')}
        </Button>
      </div>
    </div>
  );
};

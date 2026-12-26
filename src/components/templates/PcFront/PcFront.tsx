import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './PcFront.module.scss';

import { mediumName } from '@/apps/Drives/mediumName';
import { DriveLetter, DRIVE_OF, mediumIn, useFsStore } from '@/common/fs';
import { playDriveNoise } from '@/common/sound/driveNoise';

/** Touches du démarrage, pour la souris et le doigt. */
const KEYS: [key: string, label: string][] = [
  ['Delete', 'delete'], ['F8', 'F8'], ['F12', 'F12'], ['F3', 'F3'], ['Escape', 'escape'], ['ArrowUp', '▲'], ['ArrowDown', '▼'], ['Enter', 'enter'],
];
const BAYS: DriveLetter[] = ['D:', 'A:'];

const pressKey = (key: string, held?: KeyboardEventInit) => window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...held }));

/** Après un clic, le clavier revient à l'écran ; au clavier, le bouton garde le focus. */
const releaseKeyboard = ({ detail }: React.MouseEvent) => {
  if (detail > 0 && document.activeElement instanceof HTMLElement) document.activeElement.blur();
};

/** Un bouton du boîtier s'entend, courant ou pas. */
const press = (action: () => void) => () => {
  playDriveNoise('button');
  action();
};

interface PcFrontProps {
  isOn: boolean;
  /** Windows tourne, mais sans barre des tâches : une seule combinaison y sert encore. */
  isWindows?: boolean;
  onReset: () => void;
  /** Bouton de mise en marche : allume, ou coupe le courant. */
  onPower: () => void;
}

/**
 * La façade du boîtier, tant que Windows n'est pas là pour ouvrir ses propres
 * fenêtres, ou qu'il a perdu son menu Démarrer : on y change la disquette et le
 * CD, et on y redémarre.
 */
export const PcFront: React.FC<PcFrontProps> = ({ isOn, isWindows = false, onReset, onPower }) => {
  const { t } = useTranslation('PcFront');
  const media = useFsStore((state) => state.media);
  const { insertMedium, ejectDrive } = useFsStore.getState();
  const [isOpen, setIsOpen] = useState(false);
  const [bay, setBay] = useState<DriveLetter | null>(null);

  const renderBay = (drive: DriveLetter) => {
    const inserted = mediumIn(media, drive);
    const isFloppy = drive === 'A:';
    const isChoosing = bay === drive;
    return (
      <div key={drive} className={styles.bay}>
        <button
          type="button"
          className={isFloppy ? styles.floppy : styles.disc}
          aria-expanded={isChoosing}
          aria-label={t(isFloppy ? 'floppyDrive' : 'discDrive')}
          onClick={() => setBay(isChoosing ? null : drive)}
        >
          <span className={styles.slot} />
          <em>{inserted ? mediumName(inserted) : t('empty')}</em>
          <i data-lit={inserted ? '' : undefined} />
        </button>
        {isChoosing && (
          <ul>
            {media.filter(({ kind }) => DRIVE_OF[kind] === drive).map((medium) => (
              <li key={medium.id}>
                <button
                  type="button"
                  aria-pressed={medium.isInserted}
                  onClick={() => {
                    if (medium.isInserted) ejectDrive(drive);
                    else insertMedium(medium.id);
                    // Sans courant, le tiroir et les moteurs ne bougent pas ; le ressort du lecteur de disquettes, si.
                    if (medium.isInserted && isFloppy) playDriveNoise('floppyOut');
                    else if (isOn) playDriveNoise(medium.isInserted ? 'tray' : isFloppy ? 'floppy' : 'disc');
                    setBay(null);
                  }}
                >
                  {medium.isInserted ? t('eject', { name: mediumName(medium) }) : mediumName(medium)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <aside className={styles.front} data-pc-front="" data-windows={isWindows ? '' : undefined} aria-label={t('title')} onClick={releaseKeyboard}>
      {isOpen && (
        <div className={styles.case}>
          {BAYS.map(renderBay)}
          <div className={styles.buttons}>
            <button type="button" className={styles.power} data-lit={isOn ? '' : undefined} onClick={press(onPower)}>{t(isOn ? 'powerOff' : 'powerOn')}</button>
            <button type="button" className={styles.reset} disabled={!isOn} onClick={press(onReset)}>{t('reset')}</button>
          </div>
          <div className={styles.keys} role="group" aria-label={t('keys')}>
            {isWindows ? (
              <button
                type="button"
                onClick={() => {
                  // Elle cacherait la fenêtre qu'on vient d'appeler.
                  setIsOpen(false);
                  pressKey('Delete', { ctrlKey: true, altKey: true });
                }}
              >
                {t('key.security')}
              </button>
            ) : (
              KEYS.map(([key, label]) => (
                <button key={key} type="button" disabled={!isOn} onClick={() => pressKey(key)}>
                  {/^[a-z]/.test(label) ? t(`key.${label}`) : label}
                </button>
              ))
            )}
          </div>
          <p>{t(isWindows ? 'windowsHint' : 'hint')}</p>
        </div>
      )}
      <button type="button" className={styles.toggle} aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>{t('title')}</button>
    </aside>
  );
};

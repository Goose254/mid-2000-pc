import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './administration.module.scss';

import { createPoint, isRestoreOn } from '@/apps/SystemRestore/restoreStore';
import { DriverSource, installDriver } from '@/common/drivers/install';
import { playDriveNoise } from '@/common/sound/driveNoise';
import type { Device } from '@/common/stores/deviceCatalog';
import { useSystemSettingsStore } from '@/common/stores/systemSettingsStore';
import { UnsignedDriverDialog } from './UnsignedDriverDialog';

const INSTALL_MS = 3800;

/** `restart` : installé, mais il faut redémarrer. */
export type InstallResult = 'done' | 'restart' | 'refused';

interface InstallDriverProps {
  windowId: string;
  device: Device;
  source: DriverSource;
  onDone: (result: InstallResult) => void;
}

/** Copie d'un pilote, après l'avertissement si Microsoft ne l'a pas validé. */
export const InstallDriver: React.FC<InstallDriverProps> = ({ windowId, device, source, onDone }) => {
  const { t } = useTranslation('Administration', { keyPrefix: 'devices.wizard' });
  const signing = useSystemSettingsStore((state) => state.settings.driverSigning);
  const [isAccepted, setIsAccepted] = useState(source.isSigned || signing === 'ignore');

  useEffect(() => {
    if (!isAccepted) return;
    playDriveNoise('disc');
    // Un pilote non signé peut tout casser : Windows prend d'abord un point de restauration.
    if (!source.isSigned && isRestoreOn()) createPoint('manual', t('restorePoint'));
    const timer = window.setTimeout(() => {
      try {
        onDone(installDriver(device, source) ? 'restart' : 'done');
      } catch {
        // Disque plein, ou CD retiré pendant la copie.
        onDone('refused');
      }
    }, INSTALL_MS);
    return () => window.clearTimeout(timer);
    // Une seule installation par page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAccepted]);

  return (
    <>
      <div className={styles.installing}>
        <div role="progressbar" aria-label={t('installing')}>{isAccepted && <i style={{ animationDuration: `${INSTALL_MS}ms` }} />}</div>
        {isAccepted && !source.isSigned && <p>{t('backup')}</p>}
      </div>
      {!isAccepted && (
        <UnsignedDriverDialog windowId={windowId} name={source.name} isBlocked={signing === 'block'} onContinue={() => setIsAccepted(true)} onStop={() => onDone('refused')} />
      )}
    </>
  );
};

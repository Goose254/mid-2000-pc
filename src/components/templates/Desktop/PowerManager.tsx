import React, { useEffect, useState } from 'react';
import styles from '@/components/templates/Screensaver/Screensaver.module.scss';

import { usePowerStore } from '@/common/stores/powerStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { ACTIVITY, useIdle } from '@/common/utils/useIdle';

const orNever = (minutes: number): number | null => (minutes === 0 ? null : minutes);

/** « Options d'alimentation » : éteint l'écran, puis met en veille, après l'attente choisie. */
export const PowerManager: React.FC = () => {
  const { monitorOff, standby } = usePowerStore((state) => state.settings);
  const isStandby = useSystemStore((state) => state.isStandby);
  const [isMonitorOff, setIsMonitorOff] = useState(false);
  useIdle(isMonitorOff || isStandby ? null : orNever(monitorOff), () => setIsMonitorOff(true));
  useIdle(isStandby ? null : orNever(standby), () => {
    setIsMonitorOff(false);
    useSystemStore.getState().setStandby(true);
  });

  useEffect(() => {
    if (!isMonitorOff) return;
    const wake = () => setIsMonitorOff(false);
    ACTIVITY.forEach((type) => window.addEventListener(type, wake, true));
    return () => ACTIVITY.forEach((type) => window.removeEventListener(type, wake, true));
  }, [isMonitorOff]);

  return isMonitorOff ? <div className={styles.screensaver} data-popup="" data-monitor-off="" /> : null;
};

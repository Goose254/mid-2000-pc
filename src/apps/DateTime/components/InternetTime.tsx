import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTimeZoneStore, zoneShift } from '../timeZones';
import styles from './dateTime.module.scss';

import { isOnline } from '@/common/stores/networkStore';
import { serviceState } from '@/common/stores/servicesStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { tried } from '@/common/tips/triedStore';
import { setSystemTime } from '@/common/utils/systemClock';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';

/** Serveurs proposés par Windows XP. */
const SERVERS = ['time.windows.com', 'time.nist.gov'];
const SYNC_MS = 1600;

const useTimeServerStore = createSettingsStore<{ isAutomatic: boolean; server: string; lastSync: number | null }>('mid-2000-pc-time-server-v1', {
  isAutomatic: true,
  server: SERVERS[0],
  lastSync: null,
});

/** « Temps Internet » : remet le PC à l'heure du vrai ordinateur. Il y faut le réseau et le service Horloge Windows. */
export const InternetTime: React.FC<{ onSync: () => void }> = ({ onSync }) => {
  const { t, i18n } = useTranslation('DateTime');
  const { settings, change } = useTimeServerStore();
  const { server, lastSync } = settings;
  const [state, setState] = useState<'idle' | 'syncing' | 'failed'>('idle');

  const onSyncRef = useRef(onSync);
  onSyncRef.current = onSync;

  useEffect(() => {
    if (state !== 'syncing') return;
    const timer = window.setTimeout(() => {
      if (!isOnline() || !serviceState('W32Time').isRunning) {
        setState('failed');
        return;
      }
      const now = Date.now() + zoneShift(useTimeZoneStore.getState().settings.zone, new Date());
      setSystemTime(now);
      change({ lastSync: now });
      tried('temps-internet');
      setState('idle');
      onSyncRef.current();
    }, SYNC_MS);
    return () => window.clearTimeout(timer);
  }, [state, change]);

  const time = lastSync ? new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short', timeStyle: 'short' }).format(lastSync) : '';
  const report = state === 'syncing' ? t('syncing', { server }) : state === 'failed' ? t('syncFailed', { server }) : lastSync ? t('synced', { server, time }) : '';
  return (
    <fieldset className={styles.internetTime}>
      <Checkbox label={t('sync')} checked={settings.isAutomatic} onChange={({ target }) => change({ isAutomatic: target.checked })} />
      <div>
        <label>
          {t('server')}
          <Select value={server} disabled={!settings.isAutomatic} onChange={({ target }) => change({ server: target.value })}>
            {SERVERS.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </Select>
        </label>
        <Button disabled={!settings.isAutomatic || state === 'syncing'} onClick={() => setState('syncing')}>
          {t('update')}
        </Button>
      </div>
      <p role="status">{report}</p>
      <p>{t('syncNote')}</p>
    </fieldset>
  );
};

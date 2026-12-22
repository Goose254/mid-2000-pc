import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { useAppsStore } from '@/common/stores/appsStore';
import { useBalloonStore } from '@/common/stores/balloonStore';
import { useLanStatus, useNetworkStore } from '@/common/stores/networkStore';
import { isAtRisk, useSecurityStore } from '@/common/stores/securityStore';
import { readStored, writeStored } from '@/common/utils/storage';

const TOUR_KEY = 'mid-2000-pc-tour-v1';
/** Attente après l'ouverture de la session. */
const TOUR_MS = 12_000;
const SECURITY_MS = 25_000;

/** Ce que Windows signale de lui-même : la visite guidée, la sécurité, le réseau. */
export const SessionAlerts: React.FC = () => {
  const { t } = useTranslation('common', { keyPrefix: 'balloon' });
  const status = useLanStatus();
  const previousStatus = useRef(status);
  const latest = useRef(t);
  latest.current = t;

  useEffect(() => {
    const { show } = useBalloonStore.getState();
    const { launchApp } = useAppsStore.getState();
    const tour = window.setTimeout(() => {
      if (readStored(TOUR_KEY)) return;
      writeStored(TOUR_KEY, true);
      show({ anchor: 'clock', title: latest.current('tour.title'), text: latest.current('tour.text'), icon: 'info', onClick: () => void launchApp('tourstart.exe') });
    }, TOUR_MS);
    const security = window.setTimeout(() => {
      if (!isAtRisk(useSecurityStore.getState().settings)) return;
      show({ anchor: 'security', title: latest.current('risk.title'), text: latest.current('risk.text'), icon: 'error', onClick: () => void launchApp('wscui.cpl') });
    }, SECURITY_MS);
    return () => {
      window.clearTimeout(tour);
      window.clearTimeout(security);
    };
  }, []);

  useEffect(() => {
    const before = previousStatus.current;
    previousStatus.current = status;
    if (before === status || status === 'disabled' || !useNetworkStore.getState().settings.showTrayIcon) return;
    const key = status === 'connected' ? 'connected' : 'unplugged';
    useBalloonStore.getState().show({
      anchor: 'network',
      title: latest.current(`${key}.title`),
      text: latest.current(`${key}.text`),
      icon: key === 'connected' ? 'info' : 'error',
      onClick: () => void useAppsStore.getState().launchApp('ncstatus.exe'),
    });
  }, [status]);

  return null;
};

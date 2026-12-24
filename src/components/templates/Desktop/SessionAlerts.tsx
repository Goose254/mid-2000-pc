import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import type { UpdateDriverLaunchArgs } from '@/apps/Administration/devices/launchArgs';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { openPath } from '@/apps/openPath';
import { startScheduler } from '@/apps/ScheduledTasks/scheduler';
import { startSystemRestore } from '@/apps/SystemRestore/session';
import { devicesWithoutDriver } from '@/common/drivers/install';
import { useFsStore } from '@/common/fs';
import { isRemoteSession } from '@/common/network/link';
import { BASIC_MODES, isSameSize } from '@/common/screen/screenModes';
import { changeScreen, useScreenStore } from '@/common/screen/screenStore';
import { useAppsStore } from '@/common/stores/appsStore';
import { useDeviceStatusStore } from '@/common/stores/devicesStore';
import { useDiskSpaceStore } from '@/common/stores/diskSpaceStore';
import { useBalloonStore } from '@/common/stores/balloonStore';
import { useLanStatus, useNetworkStore } from '@/common/stores/networkStore';
import { isAtRisk, useSecurityStore } from '@/common/stores/securityStore';
import { logEvent } from '@/common/stores/eventLogStore';
import { useStartupStore } from '@/common/stores/startupStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { readStored, writeStored } from '@/common/utils/storage';

const TOUR_KEY = 'mid-2000-pc-tour-v1';
/** Attente après l'ouverture de la session. */
const TOUR_MS = 12_000;
const STARTUP_MS = 1_500;
const SECURITY_MS = 25_000;
const HARDWARE_MS = 2_500;
const DISPLAY_MS = 6_000;

/** Ce que Windows signale de lui-même : la visite guidée, la sécurité, le réseau. */
export const SessionAlerts: React.FC = () => {
  const { t } = useTranslation('common', { keyPrefix: 'balloon' });
  const status = useLanStatus();
  const isDiskFull = useDiskSpaceStore((state) => state.isFull);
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

  // Le navigateur ne laisse plus de place : ce qui suit ne serait gardé qu'en mémoire.
  useEffect(() => {
    if (!isDiskFull) return;
    useBalloonStore.getState().show({
      anchor: 'clock',
      title: latest.current('diskFull.title'),
      text: latest.current('diskFull.text'),
      icon: 'warning',
      onClick: () => void useAppsStore.getState().launchApp('cleanmgr.exe'),
    });
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDiskFull]);

  // Matériel sans pilote : son assistant s'ouvre. Pour un écran trop petit sans raison à régler, une bulle suffit.
  useEffect(() => {
    if (isRemoteSession() || useSystemStore.getState().isSafeMode) return;
    const hardware = window.setTimeout(() => {
      const { launchApp } = useAppsStore.getState();
      devicesWithoutDriver().forEach(({ id }) => void launchApp('newdev.dll', { device: id, isNew: true } satisfies UpdateDriverLaunchArgs));
    }, HARDWARE_MS);
    const display = window.setTimeout(() => {
      const isKnown = devicesWithoutDriver().every(({ id }) => id !== 'gpu');
      if (!isKnown || !useDeviceStatusStore.getState().hasBasicVideo || !isSameSize(useScreenStore.getState().settings.basicSize, BASIC_MODES[0])) return;
      useBalloonStore.getState().show({
        anchor: 'clock',
        title: latest.current('lowResolution.title'),
        text: latest.current('lowResolution.text'),
        icon: 'info',
        onClick: () => changeScreen({ basicSize: BASIC_MODES[1] }),
      });
    }, DISPLAY_MS);
    return () => {
      window.clearTimeout(hardware);
      window.clearTimeout(display);
    };
  }, []);

  useEffect(startScheduler, []);
  useEffect(startSystemRestore, []);

  // Dossier « Démarrage » ; Maj enfoncée pendant l'ouverture de la session l'ignore.
  useEffect(() => {
    let isSkipped = false;
    const watch = ({ key }: KeyboardEvent) => {
      isSkipped ||= key === 'Shift';
    };
    window.addEventListener('keydown', watch);
    const timer = window.setTimeout(() => {
      window.removeEventListener('keydown', watch);
      const fs = useFsStore.getState();
      const { disabled } = useStartupStore.getState().settings;
      if (isSkipped || useSystemStore.getState().isSafeMode || !fs.exists(SPECIAL_PATHS.startup)) return;
      fs.readDir(SPECIAL_PATHS.startup).filter(({ name }) => !disabled.includes(name)).forEach(({ path }) => openPath(path));
    }, STARTUP_MS);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', watch);
    };
  }, []);

  useEffect(() => {
    const before = previousStatus.current;
    previousStatus.current = status;
    if (before !== status) logEvent('system', status === 'connected' ? 'info' : 'warning', 'Tcpip', status === 'connected' ? 4201 : 4202, status === 'connected' ? 'lanUp' : 'lanDown');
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

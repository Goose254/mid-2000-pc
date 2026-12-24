import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { bootTimeout, hasBootFlag, setBootFlag, setBootTimeout } from '@/common/bootIni';
import { masterVolume, useSoundStore } from '@/common/sound/soundStore';
import { DEVICES, setDeviceEnabled, useDevicesStore } from '@/common/stores/devicesStore';
import { clearLog, logEvent, useEventLogStore } from '@/common/stores/eventLogStore';
import { isOnline } from '@/common/stores/networkStore';
import { changeService, serviceState, SERVICES, startServices, useServicesStore } from '@/common/stores/servicesStore';

const BOOT = '[boot loader]\r\ntimeout=30\r\ndefault=multi(0)disk(0)\\WINDOWS\r\n[operating systems]\r\nmulti(0)disk(0)\\WINDOWS="Microsoft Windows XP" /fastdetect';

beforeEach(() => {
  useServicesStore.getState().change({ states: {} });
  useDevicesStore.getState().change({ disabled: [], removed: [] });
  useEventLogStore.getState().change({ events: [], lastId: 0 });
  useSoundStore.getState().change({ volume: 0.5, isMuted: false });
});

describe('boot.ini', () => {
  it('change le délai et les options sans toucher au reste', () => {
    expect(bootTimeout(setBootTimeout(BOOT, 12))).toBe(12);
    expect(bootTimeout(setBootTimeout(BOOT, NaN))).toBe(3);
    const safe = setBootFlag(BOOT, '/SAFEBOOT', true);
    expect(hasBootFlag(safe, '/SAFEBOOT')).toBe(true);
    expect(setBootFlag(safe, '/SAFEBOOT', false)).toBe(BOOT);
    expect(setBootFlag('', '/SAFEBOOT', true)).toBe('');
  });
});

describe('services', () => {
  it('sans Audio Windows, plus de son', () => {
    expect(masterVolume()).toBe(0.5);
    changeService('AudioSrv', { isRunning: false });
    expect(masterVolume()).toBe(0);
    expect(useEventLogStore.getState().settings.events[0]).toMatchObject({ code: 7036, message: 'serviceStopped' });
  });

  it('repart au démarrage, sauf s’il est désactivé', () => {
    changeService('AudioSrv', { isRunning: false });
    changeService('Themes', { isRunning: false, startup: 'disabled' });
    startServices();
    expect(serviceState('AudioSrv').isRunning).toBe(true);
    expect(serviceState('Themes').isRunning).toBe(false);
  });

  it('ont tous un nom et une description', () => {
    for (const id of Object.keys(SERVICES)) for (const key of ['name', 'text']) expect(i18n.exists(`Administration:service.${id}.${key}`), id).toBe(true);
  });
});

describe('périphériques', () => {
  it('désactive la carte son et la carte réseau', () => {
    setDeviceEnabled('sound-card', false);
    expect(masterVolume()).toBe(0);
    setDeviceEnabled('nic', false);
    expect(isOnline()).toBe(false);
    setDeviceEnabled('nic', true);
    expect(isOnline()).toBe(true);
    expect(DEVICES.every((device) => i18n.exists(`Administration:devices.class.${device.class}`))).toBe(true);
  });
});

describe('journal des événements', () => {
  it('garde les plus récents, et s’efface journal par journal', () => {
    for (let index = 0; index < 210; index++) logEvent('system', 'info', 'EventLog', 6005, 'started');
    logEvent('application', 'error', 'Application Error', 1000, 'crash', { program: 'x.exe' });
    expect(useEventLogStore.getState().settings.events).toHaveLength(200);
    clearLog('system');
    expect(useEventLogStore.getState().settings.events.map(({ log }) => log)).toEqual(['application']);
  });
});

import { beforeEach, describe, expect, it } from 'vitest';

import { programAt } from '@/apps/Programs/exe/programFile';
import { createInitialFs, useFsStore } from '../../fs';
import { DEVICES, driverOf, installedDevice, isDeviceWorking, setDeviceEnabled, useDevicesStore, useDeviceStatusStore } from '../../stores/devicesStore';
import { useNetworkCardStore, useNetworkStore } from '../../stores/networkStore';
import { compareDrivers, fits, parseInf, signatureOf, writeInf } from '../inf';
import { bestDriver, canRollBack, confirmDrivers, devicesWithoutDriver, findDrivers, installDriver, isBetter, loadDrivers, rollBackDriver, uninstallDriver } from '../install';
import { findPackage, packageFiles, packageOfSetup, PACKAGES, setupContent } from '../packages';

const gpu = DEVICES.find(({ id }) => id === 'gpu')!;
const sound = DEVICES.find(({ id }) => id === 'sound-card')!;
const fs = () => useFsStore.getState();
const MINIPORT = 'C:\\WINDOWS\\system32\\drivers\\nv4_mini.sys';

/** Décompresse un pilote dans un dossier et le retrouve. */
const unpack = (id: string, folder = `C:\\${id}`) => {
  fs().addFolder(folder, packageFiles(findPackage(id)!, 0));
  return findDrivers(folder, DEVICES.find((device) => device.id === findPackage(id)!.device)!)[0];
};

beforeEach(() => {
  const { root, media, trash } = createInitialFs();
  useFsStore.setState({ root, media, trash, offline: [] });
  useDevicesStore.getState().change({ disabled: [], removed: [], drivers: {}, previous: {}, untested: [], hasStopped: false });
  useDeviceStatusStore.setState({ failed: [], needsRestart: [], hasBasicVideo: false });
  useNetworkStore.getState().change({ isLanEnabled: true });
});

describe('fichiers .inf', () => {
  it('se relisent tels qu’ils sont écrits', () => {
    const inf = { provider: 'NVIDIA', date: '2005-12-10', version: '8.1.9.8', models: [{ name: 'GeForce', hardwareId: 'PCI\\VEN_10DE&DEV_0091' }], files: ['a.sys', '..\\b.dll'], catalog: 'a.cat' };
    expect(parseInf(writeInf(inf, 'Display'))).toEqual(inf);
    expect(parseInf('[Version]\nProvider=X')).toBeNull();
  });

  it('reconnaissent leur matériel, et lui seul', () => {
    const inf = parseInf(unpack('geforce-81.98') ? String(fs().readFile('C:\\geforce-81.98\\nv4_disp.inf')) : '')!;
    expect(fits(inf, gpu.hardwareId)).toBe(true);
    expect(fits(inf, sound.hardwareId)).toBe(false);
  });

  it('se comparent par la date, puis par la version', () => {
    const at = (date: string, version: string) => ({ provider: '', date, version });
    expect(compareDrivers(at('2005-12-10', '1.0'), at('2005-06-24', '9.0'))).toBeGreaterThan(0);
    expect(compareDrivers(at('2005-06-24', '5.10.0.6010'), at('2005-06-24', '5.10.0.5890'))).toBeGreaterThan(0);
    expect(compareDrivers(at('2005-06-24', '1.2'), at('2005-06-24', '1.2'))).toBe(0);
  });

  it('perdent leur signature quand on les retouche', () => {
    expect(unpack('geforce-81.98').isSigned).toBe(true);
    expect(unpack('geforce-84.20').isSigned).toBe(false);
    const path = 'C:\\geforce-81.98\\nv4_disp.inf';
    fs().writeFile(path, `${fs().readFile(path)}; retouché`);
    expect(findDrivers('C:\\geforce-81.98', gpu)[0].isSigned).toBe(false);
    expect(signatureOf('a')).not.toBe(signatureOf('b'));
  });
});

describe('paquets', () => {
  it('se retrouvent depuis leur programme d’installation', () => {
    PACKAGES.forEach((driver) => expect(packageOfSetup(setupContent(driver))).toBe(driver));
    expect(packageOfSetup('')).toBeUndefined();
    fs().writeFile('C:\\setup.exe', setupContent(PACKAGES[3]));
    expect(fs().stat('C:\\setup.exe')?.size).toBe(PACKAGES[3].size);
  });

  it('sont sur le CD des pilotes, dont les versions sont celles d’origine', () => {
    fs().insertMedium('cd-drivers');
    const found = findDrivers('D:\\', gpu);
    expect(found).toHaveLength(1);
    expect(found[0].isSigned).toBe(true);
    expect(isBetter(found[0], gpu)).toBe(false);
  });
});

describe('installation', () => {
  it('préfère un pilote signé, même plus ancien', () => {
    expect(bestDriver([unpack('geforce-84.20'), unpack('geforce-81.98')])?.inf.version).toBe('8.1.9.8');
  });

  it('remplace les fichiers, garde les anciens et demande un redémarrage à la carte graphique', () => {
    expect(installDriver(gpu, unpack('geforce-81.98'))).toBe(true);
    expect(driverOf(gpu)?.version).toBe('8.1.9.8');
    expect(fs().readFile(MINIPORT)).toBe('MZ nv4_mini.sys 8.1.9.8');
    expect(useDeviceStatusStore.getState().needsRestart).toEqual(['gpu']);
    expect(canRollBack(gpu)).toBe(true);

    rollBackDriver(gpu);
    expect(driverOf(gpu)?.version).toBe('7.7.7.2');
    expect(fs().readFile(MINIPORT)).not.toContain('8.1.9.8');
    expect(canRollBack(gpu)).toBe(false);
  });

  it('retrouve la sauvegarde depuis le matériel tel que Windows le montre', () => {
    const shown = () => installedDevice(gpu, useDevicesStore.getState().settings.drivers);
    installDriver(shown(), unpack('geforce-84.20'));
    expect(canRollBack(shown())).toBe(true);
    rollBackDriver(shown());
    expect(fs().readFile(MINIPORT)).not.toContain('8.4.2.0');
    uninstallDriver(shown());
    expect(fs().exists(MINIPORT)).toBe(false);
  });

  it('est installé par un vrai programme, pas par un fichier endommagé', () => {
    fs().writeFile('C:\\pilote.exe', setupContent(PACKAGES[0]));
    expect(programAt('C:\\pilote.exe')).toBeUndefined();
    fs().writeFile('C:\\pilote.exe', 'abîmé');
    expect(programAt('C:\\pilote.exe')).toBeNull();
  });

  it('revient deux fois en arrière sans se tromper de version', () => {
    installDriver(gpu, unpack('geforce-81.98'));
    installDriver(gpu, unpack('geforce-84.20'));
    rollBackDriver(gpu);
    expect(driverOf(gpu)?.version).toBe('8.1.9.8');
  });
});

describe('démarrage', () => {
  it('s’arrête sur un pilote défectueux, sauf en mode sans échec ou VGA', () => {
    installDriver(gpu, unpack('geforce-84.20'));
    expect(loadDrivers([])).toBe('nv4_mini.sys');
    expect(useDevicesStore.getState().settings.hasStopped).toBe(true);
    expect(loadDrivers(['/SAFEBOOT:MINIMAL'])).toBeNull();
    expect(loadDrivers(['/BASEVIDEO'])).toBeNull();
    expect(useDeviceStatusStore.getState().hasBasicVideo).toBe(true);
  });

  it('remet l’ancien pilote avec la dernière bonne configuration', () => {
    installDriver(gpu, unpack('geforce-81.98'));
    confirmDrivers();
    installDriver(gpu, unpack('geforce-84.20'));
    expect(loadDrivers(['/LASTGOOD'])).toBeNull();
    expect(driverOf(gpu)?.version).toBe('8.1.9.8');
    // Rien n'a changé depuis : la dernière bonne configuration est l'actuelle.
    confirmDrivers();
    expect(loadDrivers(['/LASTGOOD'])).toBeNull();
    expect(driverOf(gpu)?.version).toBe('8.1.9.8');
  });

  it('se rabat sur la carte VGA quand le fichier du pilote manque', () => {
    fs().deletePermanently(MINIPORT);
    expect(loadDrivers([])).toBeNull();
    expect(useDeviceStatusStore.getState()).toMatchObject({ failed: ['gpu'], hasBasicVideo: true });
  });
});

describe('matériel sans pilote', () => {
  it('n’a plus de nom et attend qu’on s’occupe de lui', () => {
    uninstallDriver(sound);
    expect(installedDevice(sound, useDevicesStore.getState().settings.drivers).class).toBe('unknown');
    expect(devicesWithoutDriver()).toEqual([sound]);
    expect(isDeviceWorking('sound-card')).toBe(false);
    fs().insertMedium('cd-drivers');
    const [source] = findDrivers('D:\\', sound);
    expect(isBetter(source, sound)).toBe(true);
    expect(installDriver(sound, source)).toBe(false);
    expect(isDeviceWorking('sound-card')).toBe(true);
  });

  it('coupe le réseau', () => {
    uninstallDriver(DEVICES.find(({ id }) => id === 'nic')!);
    expect(useNetworkCardStore.getState().isWorking).toBe(false);
  });

  it('fait disparaître son lecteur, qui revient avec son disque', () => {
    fs().insertMedium('cd-drivers');
    setDeviceEnabled('dvd', false);
    expect(fs().offline).toEqual(['D:']);
    expect(fs().exists('D:\\VIDEO')).toBe(false);
    setDeviceEnabled('dvd', true);
    expect(fs().exists('D:\\VIDEO')).toBe(true);
    // Le contrôleur entraîne le lecteur de disquettes.
    setDeviceEnabled('fdc', false);
    expect(fs().offline).toEqual(['A:']);
  });
});

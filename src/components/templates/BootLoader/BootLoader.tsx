import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { bootOrder, BOOT_DEVICES, BootDevice, loadCmos } from '@/common/bios/cmos';
import { BootFailure, BootList, bootStep, BootSystem, systemFailure } from '@/common/boot/bootTarget';
import { useFsStore } from '@/common/fs';
import { useDevicesStore } from '@/common/stores/devicesStore';
import { tried } from '@/common/tips/triedStore';
import { TextScreen } from '../TextScreen/TextScreen';
import { TextGrid } from '../TextScreen/textGrid';

/** Ce que l'ordinateur a trouvé à démarrer. */
export type BootTarget = { kind: 'dos' } | { kind: 'kolibri' } | { kind: 'setup' } | { kind: 'windows'; flags: string[] } | { kind: 'restart' };

/** Menu demandé pendant les tests du BIOS. */
export type BootMenu = 'device' | 'advanced';

const DISC_SECONDS = 5;
const MESSAGE_MS = 2500;
/** Écran noir où l'on a encore le temps d'appuyer sur F8. */
const LOADER_MS = 900;

/** Options du menu F8, et ce qu'elles ajoutent à la ligne de `boot.ini`. */
const ADVANCED: ([key: string, flags: string[]] | null)[] = [
  ['safe', ['/SAFEBOOT:MINIMAL', '/SOS']],
  ['safeNetwork', ['/SAFEBOOT:NETWORK', '/SOS']],
  ['safeCommand', ['/SAFEBOOT:MINIMAL(ALTERNATESHELL)', '/SOS']],
  null,
  ['bootLog', ['/BOOTLOG']],
  ['vga', ['/BASEVIDEO']],
  ['lastGood', ['/LASTGOOD']],
  ['debug', ['/DEBUG']],
  ['noRestart', []],
  null,
  ['normal', []],
  ['reboot', []],
  ['back', []],
];
const ADVANCED_ROWS = ADVANCED.flatMap((option, row) => (option ? [row] : []));
/** Ce que Windows propose de lui-même quand il n'a pas démarré correctement. */
const RECOVERY_ROWS = ['safe', 'safeNetwork', 'safeCommand', 'lastGood', 'normal'].map((key) => ADVANCED.findIndex((option) => option?.[0] === key));
const RECOVERY_SECONDS = 30;

type Phase =
  | { kind: 'searching'; devices: BootDevice[] }
  | { kind: 'deviceMenu'; index: number }
  | { kind: 'discPrompt'; dots: number; devices: BootDevice[] }
  | { kind: 'loader'; list: BootList }
  | { kind: 'systems'; list: BootList; index: number; seconds: number | null }
  | { kind: 'advanced'; list: BootList; index: number; row: number }
  | { kind: 'recovery'; list: BootList; row: number; seconds: number | null }
  | { kind: 'badBootIni'; list: BootList }
  | { kind: 'drivers'; system: BootSystem; count: number }
  | { kind: 'failure'; failure: BootFailure; system?: BootSystem }
  | { kind: 'noDisk' };

const DEVICE_NAMES: Record<BootDevice, string> = { Floppy: 'Removable: Floppy (1.44 MB)', 'HDD-0': 'HDD-0: ST3120026AS', 'CD-ROM': 'CD-ROM: PLEXTOR DVDR PX-716A' };

/** Pilotes que le mode sans échec énumère en se chargeant. */
const DRIVERS = ['ntoskrnl.exe', 'hal.dll', 'KDCOM.DLL', 'BOOTVID.dll', 'config\\system', 'drivers\\ACPI.sys', 'drivers\\WMILIB.SYS', 'drivers\\pci.sys', 'drivers\\isapnp.sys', 'drivers\\pciide.sys', 'drivers\\PCIIDEX.SYS', 'drivers\\MountMgr.sys', 'drivers\\ftdisk.sys', 'drivers\\PartMgr.sys', 'drivers\\VolSnap.sys', 'drivers\\atapi.sys', 'drivers\\disk.sys', 'drivers\\CLASSPNP.SYS', 'drivers\\fltmgr.sys', 'drivers\\sr.sys', 'drivers\\KSecDD.sys', 'drivers\\Ntfs.sys', 'drivers\\NDIS.sys', 'drivers\\Mup.sys'];

const hasFlag = (flags: string[], name: string): boolean => flags.some((flag) => flag.startsWith(name));

interface BootLoaderProps {
  menu: BootMenu | null;
  onBoot: (target: BootTarget) => void;
}

/** Entre le BIOS et Windows : cherche un disque qui démarre, puis `NTLDR` lit `boot.ini`. */
export const BootLoader: React.FC<BootLoaderProps> = ({ menu, onBoot }) => {
  const { t } = useTranslation('boot');
  const [phase, setPhase] = useState<Phase>(() =>
    menu === 'device' ? { kind: 'deviceMenu', index: 0 } : { kind: 'searching', devices: bootOrder(loadCmos()) }
  );

  const start = useCallback((system: BootSystem, flags: string[] = []) => {
    const failure = systemFailure(useFsStore.getState().root, system);
    const all = [...system.flags, ...flags];
    if (failure === 'hal') tried('effacer-hal-dll');
    if (failure === 'registry') tried('effacer-registre-systeme');
    if (failure) setPhase({ kind: 'failure', failure, system });
    else if (hasFlag(all, '/SOS')) setPhase({ kind: 'drivers', system: { ...system, flags: all }, count: 1 });
    else onBoot({ kind: 'windows', flags: all });
  }, [onBoot]);

  /** `NTLDR` est chargé : liste des systèmes, s'il y a un choix à faire. */
  const load = useCallback((list: BootList) => {
    if (list.isValid && list.systems.length > 1) tried('faux-systeme-boot-ini');
    if (!list.isValid) setPhase({ kind: 'badBootIni', list });
    else if (useDevicesStore.getState().settings.hasStopped) setPhase({ kind: 'recovery', list, row: RECOVERY_ROWS[3], seconds: RECOVERY_SECONDS });
    else if (list.systems.length > 1 && list.timeout > 0) setPhase({ kind: 'systems', list, index: list.index, seconds: list.timeout });
    else start(list.systems[list.index]);
  }, [start]);

  const search = useCallback((devices: BootDevice[]) => {
    const disk = useFsStore.getState();
    for (let index = 0; index < devices.length; index += 1) {
      const step = bootStep(devices[index], disk);
      if (!step) continue;
      if (step.kind === 'failure') tried(devices[index] === 'Floppy' ? 'disquette-oubliee' : 'effacer-ntldr');
      if (step.kind === 'dos' || step.kind === 'kolibri') onBoot({ kind: step.kind });
      else if (step.kind === 'failure') setPhase({ kind: 'failure', failure: step.failure });
      else if (step.kind === 'windows' && menu === 'advanced') setPhase({ kind: 'advanced', list: step.list, index: step.list.index, row: ADVANCED_ROWS[0] });
      else if (step.kind === 'windows') setPhase({ kind: 'loader', list: step.list });
      else if (step.asksKey) setPhase({ kind: 'discPrompt', dots: 1, devices: devices.slice(index + 1) });
      else onBoot({ kind: 'setup' });
      return;
    }
    setPhase({ kind: 'noDisk' });
  }, [menu, onBoot]);

  useEffect(() => {
    const steps: Partial<Record<Phase['kind'], [delay: number, next: () => void]>> = {};
    if (phase.kind === 'searching') steps.searching = [600, () => search(phase.devices)];
    if (phase.kind === 'loader') steps.loader = [LOADER_MS, () => load(phase.list)];
    if (phase.kind === 'badBootIni') steps.badBootIni = [MESSAGE_MS, () => start(phase.list.systems[0])];
    if (phase.kind === 'discPrompt') {
      steps.discPrompt = [1000, () => (phase.dots >= DISC_SECONDS ? search(phase.devices) : setPhase({ ...phase, dots: phase.dots + 1 }))];
    }
    if (phase.kind === 'systems' && phase.seconds !== null) {
      const seconds = phase.seconds - 1;
      steps.systems = [1000, () => (seconds <= 0 ? start(phase.list.systems[phase.index]) : setPhase({ ...phase, seconds }))];
    }
    if (phase.kind === 'recovery' && phase.seconds !== null) {
      const seconds = phase.seconds - 1;
      steps.recovery = [1000, () => (seconds <= 0 ? start(phase.list.systems[phase.list.index], ADVANCED[phase.row]![1]) : setPhase({ ...phase, seconds }))];
    }
    if (phase.kind === 'drivers') {
      steps.drivers = [90, () => (phase.count >= DRIVERS.length ? onBoot({ kind: 'windows', flags: phase.system.flags }) : setPhase({ ...phase, count: phase.count + 1 }))];
    }
    const step = steps[phase.kind];
    if (!step) return;
    const timer = setTimeout(step[1], step[0]);
    return () => clearTimeout(timer);
  }, [phase, search, load, start, onBoot]);

  const chooseAdvanced = (current: Extract<Phase, { kind: 'advanced' }>, row: number) => {
    const [key, flags] = ADVANCED[row]!;
    if (key === 'safeCommand') tried('f8-invite-sans-echec');
    if (key === 'reboot') onBoot({ kind: 'restart' });
    else if (key === 'back') setPhase({ kind: 'systems', list: current.list, index: current.index, seconds: null });
    else start(current.list.systems[current.index], flags);
  };

  const handleKey = (key: string, event?: KeyboardEvent): boolean => {
    if (event?.ctrlKey && event.altKey && key === 'Delete') {
      onBoot({ kind: 'restart' });
      return true;
    }
    if (event && (event.ctrlKey || event.altKey)) return false;
    const offset = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
    const isEnter = key === 'Enter';
    const picked = key.startsWith('row:') ? Number(key.slice(4)) : null;

    if (phase.kind === 'deviceMenu') {
      if (offset) setPhase({ ...phase, index: (phase.index + offset + BOOT_DEVICES.length) % BOOT_DEVICES.length });
      else if (isEnter || picked !== null) setPhase({ kind: 'searching', devices: [BOOT_DEVICES[picked ?? phase.index]] });
      else if (key === 'Escape') setPhase({ kind: 'searching', devices: bootOrder(loadCmos()) });
      else return false;
    } else if (phase.kind === 'discPrompt') {
      onBoot({ kind: 'setup' });
    } else if (phase.kind === 'searching') {
      if (!isEnter) return false;
      search(phase.devices);
    } else if (phase.kind === 'loader') {
      // Entrée passe chaque écran du démarrage, comme pendant les tests du BIOS.
      if (isEnter) load(phase.list);
      else if (key !== 'F8') return false;
      else setPhase({ kind: 'advanced', list: phase.list, index: phase.list.index, row: ADVANCED_ROWS[0] });
    } else if (phase.kind === 'systems') {
      const { length } = phase.list.systems;
      if (offset) setPhase({ ...phase, index: (phase.index + offset + length) % length, seconds: null });
      else if (isEnter || picked !== null) start(phase.list.systems[picked ?? phase.index]);
      else if (key === 'F8') setPhase({ kind: 'advanced', list: phase.list, index: phase.index, row: ADVANCED_ROWS[0] });
      else return false;
    } else if (phase.kind === 'advanced') {
      const position = ADVANCED_ROWS.indexOf(phase.row);
      if (offset) setPhase({ ...phase, row: ADVANCED_ROWS[(position + offset + ADVANCED_ROWS.length) % ADVANCED_ROWS.length] });
      else if (isEnter || picked !== null) chooseAdvanced(phase, picked ?? phase.row);
      else return false;
    } else if (phase.kind === 'recovery') {
      const position = RECOVERY_ROWS.indexOf(phase.row);
      if (offset) setPhase({ ...phase, row: RECOVERY_ROWS[(position + offset + RECOVERY_ROWS.length) % RECOVERY_ROWS.length], seconds: null });
      else if (isEnter || picked !== null) start(phase.list.systems[phase.list.index], ADVANCED[picked ?? phase.row]![1]);
      else return false;
    } else if (phase.kind === 'failure' || phase.kind === 'noDisk') {
      // Le navigateur garde Ctrl+Alt+Suppr pour lui : une touche ordinaire suffit.
      if (!isEnter && key !== ' ' && phase.kind === 'noDisk') return false;
      if (phase.kind === 'noDisk') setPhase({ kind: 'searching', devices: bootOrder(loadCmos()) });
      else onBoot({ kind: 'restart' });
    } else {
      return false;
    }
    return true;
  };

  const failureText = ({ failure, system }: Extract<Phase, { kind: 'failure' }>): string => {
    if (failure === 'ntldrFat' || failure === 'ntldrNtfs' || failure === 'ntdetect') return t(`failure.${failure}`);
    const file = failure === 'registry' ? `${system?.folder ?? '\\WINDOWS'}\\SYSTEM32\\CONFIG\\SYSTEM` : `${t('failure.windowsRoot')}\\system32\\${failure === 'hal' ? 'hal.dll' : 'ntoskrnl.exe'}.`;
    return `\n${t('failure.missing', { file, advice: t(failure === 'registry' ? 'failure.repair' : 'failure.reinstall'), interpolation: { escapeValue: false } })}`;
  };

  const grid = new TextGrid();
  let caret: [number, number] | undefined = [0, 0];
  if (phase.kind === 'deviceMenu') {
    caret = undefined;
    grid.box(18, 7, 44, 9, true, 'setupWhite').put(24, 8, 'Please select boot device:', 'setupWhite').put(19, 9, '─'.repeat(42), 'setupWhite');
    BOOT_DEVICES.forEach((device, index) => grid.put(20, 10 + index, ` ${DEVICE_NAMES[device]}`.padEnd(40), index === phase.index ? 'inverse' : 'setupWhite', `row:${index}`));
    grid.put(21, 14, '↑ and ↓ to move   ENTER to select', 'setupYellow');
  } else if (phase.kind === 'discPrompt') {
    const text = t('pressKeyForDisc') + ' .'.repeat(phase.dots - 1);
    grid.put(0, 0, text);
    caret = [text.length, 0];
  } else if (phase.kind === 'badBootIni') {
    const [system] = phase.list.systems;
    caret = [0, grid.write(0, 0, t('invalidBootIni', { path: `C:${system.folder}\\`, interpolation: { escapeValue: false } }))];
  } else if (phase.kind === 'systems') {
    caret = undefined;
    grid.put(0, 2, t('chooseSystem'));
    phase.list.systems.forEach(({ name }, index) => grid.put(4, 5 + index, ` ${name} `, index === phase.index ? 'inverse' : 'white', `row:${index}`));
    const next = grid.write(0, 7 + phase.list.systems.length, t('chooseHelp'));
    if (phase.seconds !== null) grid.put(0, next, `${t('countdown')} ${phase.seconds}`);
    grid.put(0, 23, t('f8'), 'grey', 'F8');
  } else if (phase.kind === 'advanced') {
    caret = undefined;
    grid.put(0, 0, t('advanced.title')).put(0, 1, t('advanced.select'));
    ADVANCED.forEach((option, row) => option && grid.put(4, 3 + row, ` ${t(`advanced.${option[0]}`)} `, row === phase.row ? 'inverse' : 'white', `row:${row}`));
    grid.write(0, 18, t('chooseHelp'));
  } else if (phase.kind === 'recovery') {
    caret = undefined;
    const first = grid.write(0, 0, t('recovery.text')) + 1;
    RECOVERY_ROWS.forEach((row, index) => grid.put(4, first + index, ` ${t(`advanced.${ADVANCED[row]![0]}`)} `, row === phase.row ? 'inverse' : 'white', `row:${row}`));
    const next = grid.write(0, first + RECOVERY_ROWS.length + 1, t('chooseHelp'));
    if (phase.seconds !== null) grid.put(0, next, `${t('recovery.countdown')} ${phase.seconds}`);
  } else if (phase.kind === 'drivers') {
    const shown = DRIVERS.slice(0, phase.count);
    shown.forEach((name, index) => grid.put(0, index, `multi(0)disk(0)rdisk(0)partition(${phase.system.partition})${phase.system.folder}\\System32\\${name}`));
    caret = [0, Math.min(24, shown.length)];
  } else if (phase.kind === 'failure') {
    caret = [0, grid.write(0, 0, failureText(phase))];
  } else if (phase.kind === 'noDisk') {
    caret = [0, grid.write(0, 0, 'DISK BOOT FAILURE, INSERT SYSTEM DISK AND PRESS ENTER')];
  }

  return (
    <TextScreen
      grid={grid}
      label={t('screen')}
      caret={caret}
      onKey={handleKey}
      clickKey={['discPrompt', 'failure', 'noDisk'].includes(phase.kind) ? 'Enter' : undefined}
    />
  );
};


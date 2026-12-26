/** Insérer, éjecter, graver : ce que l'on fait aux lecteurs, avec leur bruit et ce que Windows en dit. */
import i18n from 'i18next';
import { DRIVE_OF, DriveLetter, FsFolderNode, FsMedium, FsNode, isRecordable, mediumIn, pendingFiles, useFsStore } from '@/common/fs';
import { playDriveNoise } from '@/common/sound/driveNoise';
import { playSound } from '@/common/sound/playSound';
import { useAppsStore } from '@/common/stores/appsStore';
import { useBalloonStore } from '@/common/stores/balloonStore';
import { logEvent } from '@/common/stores/eventLogStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { tried } from '@/common/tips/triedStore';
import { autoPlay } from './autoPlay';
import type { BurnLaunchArgs, DriveLaunchArgs } from './launchArgs';
import { lostWrites } from './writeBehind';

const text = (key: string, values?: Record<string, unknown>): string => i18n.t(`Drives:${key}`, values);

/** Le temps que le disque se mette à tourner. */
const SPIN_MS: Record<'A:' | 'D:' | 'E:', number> = { 'A:': 0, 'D:': 1800, 'E:': 1200 };

/** Une clé n'est « nouvelle » que la première fois. */
const useHardwareStore = createSettingsStore<{ knowsUsbKey: boolean }>('mid-2000-pc-hardware-v1', { knowsUsbKey: false });

export const mediumInDrive = (drive: DriveLetter): FsMedium | null => mediumIn(useFsStore.getState().media, drive);

/** Fichiers à regraver sur le prochain CD inscriptible inséré. */
let filesToRepeat: FsNode[] = [];

export const burnAgain = (files: FsNode[]): void => {
  filesToRepeat = files;
  if (mediumInDrive('D:')) ejectMedium('D:');
  askMedium('D:');
};

export const insertMedium = (id: string): void => {
  const fs = useFsStore.getState();
  fs.insertMedium(id);
  const medium = useFsStore.getState().media.find((candidate) => candidate.id === id);
  if (!medium) return;
  const drive = DRIVE_OF[medium.kind] as 'A:' | 'D:' | 'E:';
  if (drive === 'E:') {
    playSound('deviceConnect');
    if (!useHardwareStore.getState().settings.knowsUsbKey) {
      useBalloonStore.getState().show({ anchor: 'safeRemoval', title: text('usb.found'), text: text('usb.name'), icon: 'info' });
      useBalloonStore.getState().show({ anchor: 'safeRemoval', title: text('usb.found'), text: text('usb.ready'), icon: 'info' });
      useHardwareStore.getState().change({ knowsUsbKey: true });
      logEvent('system', 'info', 'PlugPlayManager', 271, 'usbKey');
    }
  } else {
    playDriveNoise(drive === 'A:' ? 'floppy' : 'disc');
  }
  // Une disquette ne prévient pas Windows de son arrivée.
  if (drive === 'A:') return;
  window.setTimeout(() => {
    const current = mediumInDrive(drive);
    if (current?.id !== id) return;
    if (filesToRepeat.length > 0 && isRecordable(current)) {
      useFsStore.getState().addToDisc(filesToRepeat);
      filesToRepeat = [];
      openBurnWizard();
      return;
    }
    autoPlay(current);
  }, SPIN_MS[drive]);
};

/** Demande quel disque glisser dans un lecteur. */
export const askMedium = (drive?: DriveLetter, opens = false): void => void useAppsStore.getState().launchApp('insertdisk.exe', { drive, opens } satisfies DriveLaunchArgs);

export const openFormat = (drive: DriveLetter): void => void useAppsStore.getState().launchApp('format.com', { drive } satisfies DriveLaunchArgs);

export const openBurnWizard = (args: BurnLaunchArgs = {}): void => void useAppsStore.getState().launchApp('cdburn.exe', args);

/** Éjecte sans rien demander ; des fichiers en attente restent sur le CD, et Windows le rappelle. */
export const ejectMedium = (drive: DriveLetter, rest?: FsFolderNode): void => {
  const medium = mediumInDrive(drive);
  if (!medium) return;
  useFsStore.getState().ejectDrive(drive, rest);
  if (drive === 'E:') {
    playSound('deviceDisconnect');
    useBalloonStore.getState().dismiss('safeRemoval');
    return;
  }
  playDriveNoise(drive === 'A:' ? 'floppyOut' : 'tray');
  if (pendingFiles(medium).length > 0) {
    useBalloonStore.getState().show({ anchor: 'clock', title: text('burn.waitingTitle'), text: text('burn.waitingText'), icon: 'info', onClick: () => askMedium('D:') });
  }
};

/** Sort un disque à la main. Une clé arrachée perd ce que Windows n'avait pas fini d'y écrire. */
export const pullMedium = (drive: DriveLetter): void => {
  const lost = drive === 'E:' ? lostWrites() : null;
  ejectMedium(drive, lost?.root);
  if (!lost) return;
  useBalloonStore.getState().show({ anchor: 'clock', title: text('usb.lostTitle'), text: text('usb.lostText', { file: lost.file, interpolation: { escapeValue: false } }), icon: 'warning' });
  logEvent('system', 'warning', 'Fastfat', 50, 'writeLost', { file: lost.file });
  tried('cle-usb-arrachee');
};

/** « Retirer en toute sécurité » : la clé part, et Windows confirme. */
export const removeSafely = (): void => {
  if (!mediumInDrive('E:')) return;
  ejectMedium('E:');
  tried('cle-usb-retrait');
  useBalloonStore.getState().show({ anchor: 'clock', title: text('usb.safeTitle'), text: text('usb.safeText', { name: text('usb.name') }), icon: 'info' });
};

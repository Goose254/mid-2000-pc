/** Dans quel état l'ordinateur de Mamie Josette est rendu. À lire depuis sa propre page. */
import { installedBars } from '@/apps/Junk/bars';
import { ALERT_WALLPAPER, CHERCHE_TOUT_URL, JunkId, junkOf } from '@/apps/Junk/catalog';
import { useWebStore } from '@/apps/InternetExplorer/webStore';
import { programAt } from '@/apps/Programs/exe/programFile';
import { enabledStartupItems } from '@/apps/SystemTools/startupItems';
import { bootStep, missingProcess, systemFailure } from '@/common/boot/bootTarget';
import { pendingSetup } from '@/common/boot/install';
import { driverPath } from '@/common/drivers/install';
import { isFaulty } from '@/common/drivers/packages';
import { useFsStore } from '@/common/fs';
import { useSoundStore } from '@/common/sound/soundStore';
import { DEVICES, useDevicesStore } from '@/common/stores/devicesStore';
import { useDisplayStore } from '@/common/stores/displayStore';
import { useInputStore } from '@/common/stores/inputStore';
import { serviceState } from '@/common/stores/servicesStore';
import { useUsersStore } from '@/common/stores/usersStore';
import { filesIn } from '@/common/guests/disk';
import { photoIn, PHOTOS } from './photos';
import { SERIOUS } from './visit';

/** Ce qu'elle remarque, sans en faire une histoire. */
export const MINOR = ['photosLost', 'stranger', 'bird', 'sound', 'printer', 'wallpaper', 'trails'] as const;
export type Trouble = (typeof SERIOUS)[number] | (typeof MINOR)[number];

export interface Report {
  troubles: Trouble[];
}

/** Windows ira-t-il jusqu'à l'écran d'accueil ? */
const boots = (): boolean => {
  const { root, media } = useFsStore.getState();
  const step = bootStep('HDD-0', { root, media });
  if (step?.kind !== 'windows' || systemFailure(root, step.list.systems[step.list.index]) || missingProcess(root) || pendingSetup(root)) return false;
  if (useDevicesStore.getState().settings.disabled.includes('gpu')) return true;
  const fs = useFsStore.getState();
  const miniport = driverPath(DEVICES.find(({ id }) => id === 'gpu')!.files[0]);
  return !(fs.exists(miniport) && isFaulty(fs.readFile(miniport)));
};

/** Programmes de Kévin qui se lanceront encore tout seuls. */
const startingJunk = (): Set<JunkId> => {
  const fs = useFsStore.getState();
  const found = enabledStartupItems().flatMap(({ command }) => {
    const path = command.replace(/"/g, '');
    const program = /^c:/i.test(path) && fs.exists(path) ? programAt(path) : null;
    const id = program?.kind === 'program' ? junkOf(program.native?.id) : null;
    return id ? [id] : [];
  });
  return new Set(found);
};

/** Là où elle regarde ses photos. */
const IN_SIGHT = /^C:\\(Mes documents|Documents and Settings\\Utilisateur\\(Bureau|Mes documents))\\/i;

const photosState = (): 'photos' | 'photosLost' | null => {
  const photos = filesIn(useFsStore.getState().root).flatMap(({ path, file, isHidden }) => {
    const id = file.dataUrl && photoIn(file.dataUrl);
    return id ? [{ id, isInSight: !isHidden && IN_SIGHT.test(path) }] : [];
  });
  if (PHOTOS.every((id) => photos.some((photo) => photo.id === id && photo.isInSight))) return null;
  // Tant qu'il en manque qui sont encore sur le disque, on peut les retrouver.
  return PHOTOS.some((id) => photos.some((photo) => photo.id === id) && !photos.some((photo) => photo.id === id && photo.isInSight)) ? 'photos' : 'photosLost';
};

export const examine = (): Report => {
  const junk = startingJunk();
  const { users } = useUsersStore.getState();
  const { isMuted, volume, channels } = useSoundStore.getState().settings;
  const photos = photosState();
  const has: Record<Trouble, boolean> = {
    noBoot: !boots(),
    password: users.every(({ password }) => password !== undefined),
    titan: junk.has('titan'),
    ads: junk.has('promo'),
    bars: installedBars().length > 0,
    home: junk.has('service') || useWebStore.getState().homePage.startsWith(CHERCHE_TOUT_URL),
    photos: photos === 'photos',
    photosLost: photos === 'photosLost',
    stranger: !users.some(({ name }) => /josette|mamie/i.test(name)),
    bird: !junk.has('oiseau'),
    sound: isMuted || volume === 0 || channels.wave.isMuted || serviceState('AudioSrv').startup === 'disabled',
    printer: serviceState('Spooler').startup === 'disabled',
    wallpaper: useDisplayStore.getState().settings.wallpaper === ALERT_WALLPAPER,
    trails: useInputStore.getState().settings.pointerTrails > 0,
  };
  return { troubles: [...SERIOUS, ...MINOR].filter((trouble) => has[trouble]) };
};

import i18n from 'i18next';

import { FsMedium, isKolibriDisk } from '@/common/fs';

/** Ce qu'annonce l'étiquette d'un disque ; Julien a écrit son nom sur la sienne. */
export const mediumName = (medium: FsMedium): string => i18n.t(`Drives:media.${isKolibriDisk(medium) ? 'floppy-julien' : medium.id.replace(/-\d+$/, '')}`);

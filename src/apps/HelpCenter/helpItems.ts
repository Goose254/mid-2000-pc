import type { TFunction } from 'i18next';
import type { MenuEntry } from '@/components/molecules/MenuBar/MenuBar';
import { openHelp, openHelpIndex } from './openHelp';

/** Début du menu « ? » des programmes venus de Windows 3.1 : sommaire, recherche, mode d'emploi. */
export const helpItems = (t: TFunction, topic: string): (MenuEntry | null)[] => [
  { label: t('helpItems.contents'), info: 'F1', onClick: () => openHelp(topic) },
  { label: t('helpItems.search'), onClick: openHelpIndex },
  { label: t('helpItems.using'), onClick: () => openHelp() },
  null,
];

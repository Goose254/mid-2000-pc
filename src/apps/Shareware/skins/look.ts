import type React from 'react';

import { AUDIO_EXTENSIONS } from '@/common/fs';
import type { ZicampSetting } from '../settings';

export type LookId = ZicampSetting['look'];
export const LOOK_IDS: LookId[] = ['grey', 'car', 'tape', 'minitel', 'washer'];

/** Ce que le lecteur prête à un habillage. */
export interface LookProps {
  /** Ouvre le menu de Zicamp sous le pointeur. */
  onMenu: (event: React.MouseEvent) => void;
  /** Boîte « Ouvrir ». */
  onOpen: () => void;
  onToggleSide: (side: 'list' | 'equalizer') => void;
  onMinimize: () => void;
  onClose: () => void;
  windowId: string;
  /** Un menu ou une boîte est ouvert : le clavier est pour eux. */
  isBusy: boolean;
}

/** Taille d'un habillage, et son grossissement au plus : il rétrécit pour tenir sur un petit écran. */
export const LOOK_SIZES: Record<LookId, { width: number; height: number; zoom: number }> = {
  grey: { width: 275, height: 116, zoom: 2 },
  car: { width: 540, height: 158, zoom: 1 },
  tape: { width: 420, height: 332, zoom: 1 },
  minitel: { width: 456, height: 498, zoom: 1 },
  washer: { width: 320, height: 410, zoom: 1 },
};

/** Filtres de la boîte « Ouvrir ». */
export const soundFilters = (t: (key: string) => string) => [{ label: t('audioFiles'), extensions: [...AUDIO_EXTENSIONS] }, { label: t('allFiles') }];

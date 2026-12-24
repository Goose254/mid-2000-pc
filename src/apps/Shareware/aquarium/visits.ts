import { savedHomePage } from '@/apps/HomePage/address';
import { formatNumber } from '@/apps/HomePage/engine/numbers';
import { useLicencesStore } from '../licences';
import { sharewareText } from '../texts';
import type { TankWords } from './painter';

/** Visites de la page perso depuis le début, toutes versions confondues. */
export const pageVisits = (): number => savedHomePage()?.allTime ?? 0;

/** Visites qui comptent pour les poissons ; « Tout débloquer » remplit le bac. */
export const tankVisits = (): number => (useLicencesStore.getState().settings.unlocksAll ? Infinity : pageVisits());

export const tankWords = (language: string): TankWords => ({
  sign: sharewareText('aquarium.sign'),
  minitel: [sharewareText('aquarium.minitel'), sharewareText('aquarium.minitelVisits'), formatNumber(pageVisits(), language)],
});

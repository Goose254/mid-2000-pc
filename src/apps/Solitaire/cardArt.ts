/** Cartes et dos de Windows XP (`cards.dll`) : les mêmes servent à tous les jeux et à la cascade finale. */
import SpiderBack from '@/assets/cards/back-spider.png';
import type { Card } from './game';

export const CARD_WIDTH = 71;
export const CARD_HEIGHT = 96;

const ordered = (files: Record<string, string>): string[] => Object.keys(files).sort().map((path) => files[path]);

/** Trèfle, carreau, cœur puis pique, de l'as au roi : l'ordre des cartes de `game.ts`. */
const FACES = ordered(import.meta.glob<string>('/src/assets/cards/[0-9]*.png', { eager: true, query: '?url', import: 'default' }));
const BACKS = ordered(import.meta.glob<string>('/src/assets/cards/back-[0-9]*.png', { eager: true, query: '?url', import: 'default' }));

export const BACK_COUNT = BACKS.length;
/** Le dos du Spider, absent de la boîte « Choisir un dos de cartes ». */
export const SPIDER_BACK = -1;

export const faceUrl = (card: Card): string => FACES[card];
export const backUrl = (index: number): string => (index === SPIDER_BACK ? SpiderBack : (BACKS[index] ?? BACKS[0]));

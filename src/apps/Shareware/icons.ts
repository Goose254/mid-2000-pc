/** Icônes des programmes : dans la boutique de la page perso, et collées dans leur fichier `.exe`. */
import type { SharewareId } from './catalog';

const drawings = import.meta.glob<string>('./icons/*.svg', { eager: true, query: '?raw', import: 'default' });

export const iconOf = (id: SharewareId): string => drawings[`./icons/${id}.svg`].replace(/>\s+</g, '><').trim();
export const iconUrl = (id: SharewareId): string => `data:image/svg+xml,${encodeURIComponent(iconOf(id))}`;

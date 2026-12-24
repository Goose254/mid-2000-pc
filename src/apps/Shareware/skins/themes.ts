import type React from 'react';

import type { LookId } from './look';

/** Couleurs de la liste et de l'égaliseur, assorties à l'habillage. */
const COLORS: Record<LookId, Record<string, string>> = {
  grey: { face: 'linear-gradient(#41465f, #2a2d3f)', light: '#8d94b8', dark: '#12131c', ink: '#dfe3f2', trim: '#b98b34', screen: '#04070a', lit: '#3dea52', now: '#ffffff', mark: '#173a8a', key: '#565c7c', thumb: '#b98b34' },
  car: { face: 'linear-gradient(#2b2d31, #101114 60%)', light: '#50545c', dark: '#000', ink: '#cfd6de', trim: '#1f6fff', screen: '#020817', lit: '#5fa8ff', now: '#e6f2ff', mark: '#0a3a8c', key: '#24262b', thumb: '#5fa8ff', round: '7px', 'round-key': '3px' },
  tape: { face: 'linear-gradient(#ffffff, #f1ecfb)', light: '#cfc6e8', dark: '#9d92bd', ink: '#33264f', trim: '#ff3d9a', screen: '#ffffff', lit: '#2b3fa6', now: '#d4146f', mark: '#ffee9c', key: '#ffffff', thumb: '#ff3d9a', groove: '#cfc6e8', round: '4px', 'round-key': '3px' },
  minitel: { face: 'linear-gradient(#cbbd9f, #ad9f82)', light: '#e8dcc0', dark: '#75694f', ink: '#372c20', trim: '#5b4c39', screen: '#141210', lit: '#d8d4ca', now: '#ffffff', mark: '#5a564f', key: '#6a5a46', thumb: '#5b4c39', round: '9px', 'round-key': '2px', letters: "'PerfectDOS', monospace" },
  washer: { face: 'linear-gradient(#ffffff, #dfe5ea)', light: '#ffffff', dark: '#9aa8b4', ink: '#2c3a46', trim: '#9fc4dc', screen: '#0d3b45', lit: '#7ff0e2', now: '#ffffff', mark: '#1f7584', key: '#f2f6f9', thumb: '#2f9fc4', round: '10px', 'round-key': '9px' },
};

export const themeOf = (look: LookId): React.CSSProperties => Object.fromEntries(Object.entries(COLORS[look]).map(([name, value]) => [`--${name}`, value]));

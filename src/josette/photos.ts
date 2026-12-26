/** Les photos de Minou, prises en 2005 avec un appareil de deux millions de pixels. */
import i18n from 'i18next';

export const PHOTOS = ['clavier', 'carton', 'tarte', 'fenetre', 'pouce', 'sapin'] as const;
export type PhotoId = (typeof PHOTOS)[number] | 'merci';

const FUR = '#2c2a2e';
const FUR_LIGHT = '#46434a';
const WHITE = '#f1ece4';

interface Look {
  /** Couleur de l'œil ; au flash, il brille. */
  eye?: string;
  /** De -1 (à gauche) à 1 (à droite), et de -1 (en haut) à 1 (en bas). */
  gaze?: [number, number];
  isAsleep?: boolean;
}

const head = (x: number, y: number, scale: number, { eye = '#c9c44e', gaze: [gx, gy] = [0, 0], isAsleep = false }: Look = {}): string => {
  const eyeAt = (side: number) =>
    isAsleep
      ? `<path d="M${side * 33 - 15} 0q15 12 30 0" fill="none" stroke="#8b8890" stroke-width="4" stroke-linecap="round"/>`
      : `<ellipse cx="${side * 33}" cy="-2" rx="16" ry="15" fill="${eye}"/><ellipse cx="${side * 33 + gx * 7}" cy="${-2 + gy * 6}" rx="6" ry="12" fill="#0b0a0c"/><circle cx="${side * 33 + 5}" cy="-8" r="3.500" fill="#fff"/>`;
  const whiskers = [-1, 1].map((side) => [-10, 0, 10].map((tilt) => `<path d="M${side * 24} ${30 + tilt / 3}q${side * 40} ${tilt - 6} ${side * 74} ${tilt}"/>`).join('')).join('');
  return `<g transform="translate(${x} ${y}) scale(${scale})">
<path d="M-70-24-72-96-22-62zM70-24 72-96 22-62z" fill="${FUR}"/><path d="M-60-40-60-76-34-58zM60-40 60-76 34-58z" fill="#b98a86"/>
<ellipse rx="80" ry="68" fill="url(#fur)"/><path d="M0-46Q-16 4-52 32q14 34 52 36 38-2 52-36Q16 4 0-46z" fill="${WHITE}"/>
<ellipse cy="38" rx="35" ry="25" fill="#fffaf2"/>${eyeAt(-1)}${eyeAt(1)}
<path d="M-10 20h20L0 31z" fill="#cf7f83"/><path d="M0 31v7m0 0q-9 9-18 2m18-2q9 9 18 2" fill="none" stroke="#6d5c5c" stroke-width="3" stroke-linecap="round"/>
<g fill="none" stroke="#fff" stroke-width="1.600" opacity=".8">${whiskers}</g></g>`;
};

const paw = (x: number, y: number, scale = 1): string =>
  `<g transform="translate(${x} ${y}) scale(${scale})"><rect x="-19" y="-58" width="38" height="66" rx="19" fill="${FUR}"/><ellipse rx="22" ry="15" cy="4" fill="${WHITE}"/><path d="M-7 5v9M7 5v9" stroke="#c9c1b6" stroke-width="2.500"/></g>`;

const table = (y: number, color: string, edge: string): string => `<path d="M0 ${y}h640v${480 - y}H0z" fill="${color}"/><path d="M0 ${y}h640v10H0z" fill="${edge}"/>`;

/** Papier peint à fleurs du salon. */
const WALL = `<rect width="640" height="480" fill="#d9c49a"/><g fill="#c08a63" opacity=".55">${Array.from({ length: 48 }, (_, index) => {
  const x = (index % 8) * 84 + (Math.floor(index / 8) % 2) * 42;
  const y = Math.floor(index / 8) * 82 + 24;
  return `<path d="M${x} ${y}q9-15 18 0q15 9 0 18q-9 15-18 0q-15-9 0-18z"/>`;
}).join('')}</g>`;

const keys = Array.from({ length: 60 }, (_, index) => `<rect x="${118 + (index % 15) * 27}" y="${356 + Math.floor(index / 15) * 20}" width="23" height="15" rx="2"/>`).join('');

const SCENES: Record<PhotoId, { date: string; body: string }> = {
  clavier: {
    date: '14/02/05',
    body: `${WALL}${table(320, '#8a5a34', '#a9713f')}
<rect x="170" y="20" width="300" height="236" rx="14" fill="#d8d2bf"/><rect x="194" y="42" width="252" height="186" fill="#2f6fd6"/><rect x="206" y="56" width="180" height="120" fill="#fff"/><path d="M206 56h180v14H206z" fill="#1546b8"/>
<text x="214" y="94" font-family="monospace" font-size="15" fill="#222">vbnnnnnnnnnnnn</text><text x="214" y="112" font-family="monospace" font-size="15" fill="#222">nnnnnnnnnnnn,,</text><text x="214" y="130" font-family="monospace" font-size="15" fill="#222">,;;;;;;;;</text>
<path d="M250 256h140l16 40H234z" fill="#c4bda8"/><path d="M96 340h448l22 106H74z" fill="#cfc9b6"/><g fill="#efeade" stroke="#a9a390">${keys}</g>
<ellipse cx="350" cy="350" rx="190" ry="78" fill="url(#fur)"/><path d="M520 360q92 10 74-66" fill="none" stroke="${FUR}" stroke-width="28" stroke-linecap="round"/><ellipse cx="250" cy="392" rx="86" ry="34" fill="${WHITE}"/>
${head(206, 318, 1.02, { isAsleep: true })}${paw(168, 418, 0.95)}${paw(262, 424, 0.95)}`,
  },
  carton: {
    date: '03/10/04',
    body: `<rect width="640" height="480" fill="#7d7468"/><rect y="300" width="640" height="180" fill="#a39a8c"/><path d="M0 300h640" stroke="#625a50" stroke-width="6"/>
<rect x="36" y="120" width="92" height="180" fill="#5a4a38"/><path d="M36 180h92M36 240h92" stroke="#41352a" stroke-width="6"/>
<path d="M160 230h330l-30 34H190z" fill="#6d4c29"/>${head(326, 206, 1.12, { gaze: [0, -0.4] })}
<path d="M150 252h350v186H150z" fill="#c0935a"/><path d="M150 252h350v186H150z" fill="url(#shade)"/><path d="M150 252 96 300l22 20 32-26zM500 252l58 40-20 24-38-28z" fill="#d3a86d"/><path d="M308 252h34v186h-34z" fill="#d9bf8f" opacity=".7"/>
<text x="325" y="372" text-anchor="middle" font-family="Arial Black, Arial" font-weight="900" font-size="52" fill="#5d3c18">MINITEL</text>${paw(256, 262, 0.8)}${paw(398, 262, 0.8)}`,
  },
  tarte: {
    date: '12/06/05',
    body: `${WALL}<rect x="420" y="30" width="150" height="170" fill="#bfe0ee" stroke="#f4efe2" stroke-width="14"/><path d="M495 30v170M420 115h150" stroke="#f4efe2" stroke-width="8"/>
${head(250, 246, 1.25, { gaze: [0.9, 0.9] })}${table(318, '#e9e2d2', '#fbf7ec')}<g stroke="#c5534d" stroke-width="7" opacity=".55"><path d="M0 356h640M0 412h640M0 462h640M80 328v152M220 328v152M360 328v152M500 328v152M620 328v152"/></g>${paw(168, 326, 1.05)}${paw(328, 326, 1.05)}
<ellipse cx="446" cy="392" rx="150" ry="58" fill="#8f949b"/><ellipse cx="446" cy="382" rx="142" ry="52" fill="#d59a4c"/><ellipse cx="446" cy="378" rx="122" ry="41" fill="#b9772c"/>
<g fill="#5b2350" stroke="#7d3b6d" stroke-width="3">${[[380, 366], [420, 354], [466, 352], [512, 364], [402, 386], [446, 378], [492, 386], [426, 404], [470, 406]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="11"/>`).join('')}</g>`,
  },
  fenetre: {
    date: '20/11/04',
    body: `<rect width="640" height="480" fill="#6b5c4b"/><rect x="110" y="0" width="420" height="368" fill="url(#rain)"/><g stroke="#e8eef2" stroke-width="2" opacity=".5">${Array.from({ length: 40 }, (_, index) => `<path d="M${120 + ((index * 97) % 400)} ${(index * 61) % 340}l-6 22"/>`).join('')}</g>
<path d="M110 250q60-40 120 0t120 0 180 0v118H110z" fill="#55684f" opacity=".7"/><path d="M318 0v368M110 170h420" stroke="#ece6d8" stroke-width="14"/>
<path d="M60 0h110q-6 210-70 380H60zM580 0H470q6 210 70 380h40z" fill="#f3eee4" opacity=".92"/><g stroke="#d5cdbd" stroke-width="4" fill="none"><path d="M90 0q-4 200-14 380M126 0q-4 180-34 360M550 0q4 200 14 380M514 0q4 180 34 360"/></g>
<rect y="368" width="640" height="112" fill="#e6dfd0"/><rect y="368" width="640" height="10" fill="#fff"/>
<path d="M236 384q-24-150 74-178 98 28 74 178z" fill="url(#fur)"/><path d="M382 372q96 26 118-34" fill="none" stroke="${FUR}" stroke-width="24" stroke-linecap="round"/><path d="M250 178 252 96l50 34zM370 178l-2-82-50 34z" fill="${FUR}"/><ellipse cx="310" cy="184" rx="72" ry="62" fill="url(#fur)"/>`,
  },
  pouce: {
    date: '12/06/05',
    body: `<rect width="640" height="480" fill="#b59a72"/><g filter="url(#lost)"><rect y="330" width="640" height="150" fill="#7c4a2c"/>${head(270, 250, 2.05, { gaze: [0.4, 0.3] })}</g>
<path d="M640 40Q470 70 420 210q-26 96 60 126 90 20 160-60z" fill="#e2a98c"/><path d="M640 60Q520 90 470 200" fill="none" stroke="#c98b6d" stroke-width="10" opacity=".5"/><path d="M430 214q30-86 104-108 22 58-18 124-52 34-86-16z" fill="#f2cdb8"/>`,
  },
  sapin: {
    date: '25/12/04',
    body: `<rect width="640" height="480" fill="#1d1714"/><rect y="392" width="640" height="88" fill="#3a261a"/><path d="M320-60 70 410h500z" fill="#16391f"/><path d="M320 30 120 350h400z" fill="#1f4f2a"/>
<g stroke="#2c6a39" stroke-width="7" opacity=".8">${Array.from({ length: 26 }, (_, index) => { const y = 60 + index * 13; const spread = y * 0.5; const x = 320 - spread + ((index * 131) % (spread * 2)); return `<path d="m${x} ${y}-22 16m22-16 22 16"/>`; }).join('')}</g>
<path d="M230 170q90 60 190-6M176 270q150 80 300-10M130 366q190 60 390-10" fill="none" stroke="#d8b13c" stroke-width="9" stroke-dasharray="3 9"/>
${head(318, 236, 0.98, { eye: '#a8ffb0' })}${paw(252, 326, 0.9)}<g>${[[206, 214, '#c2202a'], [446, 206, '#2a62c2'], [164, 326, '#d8a02a'], [480, 318, '#c2202a'], [398, 358, '#8c2ac2'], [262, 114, '#2a62c2'], [362, 96, '#d8a02a']].map(([x, y, color]) => `<circle cx="${x}" cy="${y}" r="19" fill="${color}"/><circle cx="${Number(x) - 6}" cy="${Number(y) - 7}" r="5" fill="#fff"/>`).join('')}</g>
<circle cx="560" cy="430" r="19" fill="#c2202a"/><path d="m60 436 20-12 8 18 16-14" stroke="#d8a02a" stroke-width="8" fill="none"/>`,
  },
  merci: {
    date: '05/03/06',
    body: `${WALL}${table(352, '#8a5a34', '#a9713f')}<rect x="60" y="66" width="330" height="256" rx="14" fill="#d8d2bf"/><rect x="86" y="90" width="278" height="204" fill="#3c8a34"/>
<g fill="#fff" stroke="#8d9a8a">${[0, 1, 2, 3, 4, 5, 6].map((index) => `<rect x="${96 + index * 37}" y="${150 + index * 6}" width="31" height="44" rx="3"/>`).join('')}</g><g fill="#c2202a" font-family="Georgia, serif" font-size="18">${[0, 1, 2, 3, 4, 5, 6].map((index) => `<text x="${100 + index * 37}" y="${167 + index * 6}">${'R♥'[index % 2]}</text>`).join('')}</g>
<path d="M160 322h130l18 32H142z" fill="#c4bda8"/><path d="M408 420q-22-150 82-178 104 28 80 178z" fill="url(#fur)"/><path d="M450 420q-10-90 40-116 50 26 40 116z" fill="${WHITE}"/>${head(490, 208, 1.05, { gaze: [-0.8, 0.1] })}${paw(462, 424, 0.95)}${paw(520, 424, 0.95)}`,
  },
};

const DEFS = `<defs><radialGradient id="fur" cx=".4" cy=".25"><stop offset="0" stop-color="${FUR_LIGHT}"/><stop offset="1" stop-color="${FUR}"/></radialGradient>
<linearGradient id="shade" y2="1" x2="0"><stop stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient><linearGradient id="rain" y2="1" x2="0"><stop stop-color="#93a4ae"/><stop offset="1" stop-color="#c3ced3"/></linearGradient>
<radialGradient id="flash" r=".75"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
<filter id="lost"><feGaussianBlur stdDeviation="9"/></filter><filter id="soft"><feGaussianBlur stdDeviation="1.100"/></filter>
<filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 1.700 -.72"/></filter></defs>`;

/** Repère d'une photo dans son contenu : il la suit si on la renomme ou la déplace. */
const markOf = (id: PhotoId): string => `photo-de-minou-${id}`;

/** Image d'une photo : `data:` au contenu lisible par `photoIn`. */
export const photoUrl = (id: PhotoId): string => {
  const { date, body } = SCENES[id];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" id="${markOf(id)}" width="640" height="480" viewBox="0 0 640 480">${DEFS}<g filter="url(#soft)">${body}</g><rect width="640" height="480" fill="url(#flash)"/><rect width="640" height="480" filter="url(#grain)" opacity=".35"/><text x="622" y="462" text-anchor="end" font-family="Courier New, monospace" font-weight="700" font-size="24" fill="#ff9a2e" stroke="#7a2c00" stroke-width=".6">${date}</text></svg>`;
  return `data:image/svg+xml;size=${380_000 + body.length * 11},${encodeURIComponent(svg.replace(/\n/g, ''))}`;
};

/** Nom de son fichier. */
export const photoName = (id: PhotoId): string => i18n.t(`josette:photo.${id}`);

/** Photo que contient un fichier, d'après son image. */
export const photoIn = (dataUrl: string | undefined): PhotoId | null => {
  const found = dataUrl?.slice(0, 200).match(/photo-de-minou-([a-z]+)/)?.[1];
  return found && found in SCENES ? (found as PhotoId) : null;
};

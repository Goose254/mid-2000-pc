/** Ce que Kévin garde sur son disque : trois exposés, deux bulletins et un papier peint. */
import i18n from 'i18next';

import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { DEFAULT_STYLE, Paragraph, plainParagraph, toText } from '@/apps/WordPad/richText';
import { isRtf, readRtf, writeRtf } from '@/apps/WordPad/rtf';
import type { FsFileNode } from '@/common/fs';

const t = (key: string): string => i18n.t(`kevin:${key}`);
const escape = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const ESSAYS = ['draft', 'doom', 'good'] as const;
export type EssayId = (typeof ESSAYS)[number];

export const WALLPAPER = 'C:\\WINDOWS\\interdit.bmp';
export const NOTE = (): string => `${SPECIAL_PATHS.desktop}\\${t('note.name')}`;
export const SITE_FOLDER = (): string => `${SPECIAL_PATHS.myDocuments}\\${t('site.folder')}`;

/** Le titre en grand, le reste en Comic Sans : il a passé du temps sur la police. */
const essayParagraphs = (text: string): Paragraph[] =>
  text.split('\n').map((line, index): Paragraph => {
    const paragraph = plainParagraph(line);
    const style = index === 0 ? { ...DEFAULT_STYLE, font: 'Comic Sans MS', size: 20, color: '#0000ff', bold: true, underline: true } : { ...DEFAULT_STYLE, font: 'Comic Sans MS', size: index === 1 ? 10 : 12 };
    return { ...paragraph, align: index < 2 ? 'center' : 'left', runs: paragraph.runs.map((run) => ({ ...run, ...style })) };
  });

export const essayFile = (id: EssayId): { name: string; content: string } => ({ name: t(`essay.${id}.name`), content: writeRtf(essayParagraphs(t(`essay.${id}.text`))) });

/** Texte d'un document, mis en forme ou non. */
export const textOf = ({ content }: FsFileNode): string => (isRtf(content) ? toText(readRtf(content)) : content);

export type BulletinId = 'real' | 'fake';
const MARKS = [12, 6, 11, 9, 17, 14];

/** Bulletin passé au scanner, un peu de travers ; dans le faux, un « 1 » ajouté à la souris devant le 6. */
export const bulletinUrl = (id: BulletinId): string => {
  const [subjects, remarks] = [t('bulletin.subjects').split('|'), t('bulletin.remarks').split('|')];
  const rows = subjects
    .map((subject, row) => {
      const y = 226 + row * 52;
      const forged = id === 'fake' && row === 1 ? `<path d="M301 ${y - 17}l11-9 1 30" fill="none" stroke="#1d1df0" stroke-width="5"/>` : '';
      return `<path d="M50 ${y + 18}h500" stroke="#8a95a8"/><text x="62" y="${y}">${escape(subject)}</text><text x="334" y="${y}" text-anchor="middle" font-size="25" fill="#26349a">${MARKS[row]}</text>${forged}<text x="382" y="${y - 2}" font-size="13" font-style="italic" fill="#26349a">${escape(remarks[row])}</text>`;
    })
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" id="bulletin-${id}" width="600" height="640" viewBox="0 0 600 640"><rect width="600" height="640" fill="#c9cbc8"/><g transform="rotate(-1.400 300 320)"><path d="M22 24h560v600H22z" fill="#9b9d99"/><path d="M18 18h560v600H18z" fill="#f4f2e6"/><g font-family="Arial,Helvetica,sans-serif" font-size="17" fill="#222"><text x="298" y="78" text-anchor="middle" font-size="25" font-weight="700">${escape(t('bulletin.title'))}</text><text x="298" y="112" text-anchor="middle">${escape(t('bulletin.pupil'))}</text><path d="M50 152h500v356H50zM292 152v356M374 152v356" fill="none" stroke="#5c687d" stroke-width="1.500"/><path d="M50 184h500" stroke="#5c687d" stroke-width="1.500"/>${rows}<text x="50" y="552" font-size="15">${escape(t('bulletin.end'))}</text></g><circle cx="480" cy="560" r="36" fill="none" stroke="#7a4fa0" stroke-width="3" opacity=".6"/><path d="M455 566q20-26 28-6t26-14" fill="none" stroke="#7a4fa0" stroke-width="2.500" opacity=".7"/></g></svg>`;
  return `data:image/svg+xml;size=214016,${encodeURIComponent(svg)}`;
};

/** Bulletin que contient un fichier, même renommé ou déplacé. */
export const bulletinIn = (dataUrl: string | undefined): BulletinId | null => (dataUrl?.slice(0, 200).match(/bulletin-(real|fake)/)?.[1] as BulletinId | undefined) ?? null;

const paw = (x: number, y: number, angle: number): string =>
  `<g transform="translate(${x} ${y}) rotate(${angle})"><ellipse rx="15" ry="12"/><circle cx="-17" cy="-15" r="6"/><circle cx="-6" cy="-23" r="6.500"/><circle cx="7" cy="-23" r="6.500"/><circle cx="18" cy="-15" r="6"/></g>`;

/** La porte de sa chambre, bombée en vert. Pixel a marché dans la peinture. */
export const wallpaperUrl = (): string => {
  const planks = Array.from({ length: 8 }, (_, index) => `<path d="M${index * 128} 0h128v768H${index * 128}z" fill="${index % 2 ? '#1b1d22' : '#17191d'}"/><path d="M${index * 128} 0v768" stroke="#08090b" stroke-width="5"/><path d="M${index * 128 + 34} 0q14 190-4 390t10 378M${index * 128 + 84} 0q-12 240 4 420t-6 348" fill="none" stroke="#22252b" stroke-width="3"/>`).join('');
  const drips = [214, 338, 471, 640, 792].map((x, index) => `<path d="M${x} 372v${44 + ((index * 37) % 70)}" stroke-width="${6 + (index % 3) * 2}"/>`).join('');
  const steps = Array.from({ length: 7 }, (_, index) => paw(590 + index * 58, 700 - index * 22 + (index % 2) * 34, 68)).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 768" width="1024" height="768"><defs><filter id="b"><feGaussianBlur stdDeviation="9"/></filter></defs>${planks}<g transform="rotate(-5 512 330)" font-family="Impact,'Arial Black',sans-serif" text-anchor="middle"><text x="512" y="372" font-size="104" textLength="860" lengthAdjust="spacingAndGlyphs" fill="#7dff2a" opacity=".5" filter="url(#b)">${escape(t('wallpaper.head'))}</text><g stroke="#7dff2a" stroke-linecap="round">${drips}</g><text x="512" y="372" font-size="104" textLength="860" lengthAdjust="spacingAndGlyphs" fill="#8dff3c">${escape(t('wallpaper.head'))}</text><text x="690" y="470" font-size="44" fill="#e9e9e9">${escape(t('wallpaper.small'))}</text></g><g fill="#7dff2a" opacity=".85">${steps}</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

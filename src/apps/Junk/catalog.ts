/**
 * Ce que l'on ramassait en 2005 sans l'avoir voulu : barres d'outils, fenêtres
 * publicitaires, faux antivirus. Tous inventés, et sans danger : ils ne touchent
 * qu'au Windows de la simulation. L'oiseau, lui, ne fait de mal à personne.
 */
export const CHERCHE_TOUT_URL = 'http://www.cherche-tout.pc/';
/** Fond d'écran que pose le faux antivirus. */
export const ALERT_WALLPAPER = 'C:\\WINDOWS\\alerte.bmp';

const PROGRAM_FILES = 'C:\\Program Files';

export const JUNK = {
  cherche: { name: 'Cherche-Tout Barre', version: '3.2', publisher: 'Cherche-Tout.pc', exe: `${PROGRAM_FILES}\\Cherche-Tout\\ctbarre.exe`, size: 412_672 },
  smiley: { name: 'Smileyland', version: '1.7', publisher: 'Smileyland Corp.', exe: `${PROGRAM_FILES}\\Smileyland\\smiley.exe`, size: 1_843_200 },
  astro: { name: 'Astro-Météo', version: '2.0', publisher: 'Madame Irma SARL', exe: `${PROGRAM_FILES}\\AstroMeteo\\astro.exe`, size: 655_360 },
  promo: { name: 'Confort Web', version: '1.0', publisher: 'PromoExpress', exe: `${PROGRAM_FILES}\\ConfortWeb\\promo.exe`, size: 290_816 },
  titan: { name: 'AntiVirus Titan 2006', version: '6.66', publisher: 'SecuriMax International', exe: `${PROGRAM_FILES}\\AntiVirus Titan\\titan.exe`, size: 4_816_896 },
  /** Le désinstalleur de Titan, qui n'en est pas un. */
  platine: { name: 'AntiVirus Titan 2006', version: '6.66', publisher: 'SecuriMax International', exe: `${PROGRAM_FILES}\\AntiVirus Titan\\desinst.exe`, size: 61_440 },
  /** Remet la page de démarrage de Cherche-Tout ; aucune désinstallation n'en parle. */
  service: { name: 'chtsrv', version: '3.2', publisher: '', exe: 'C:\\WINDOWS\\chtsrv.exe', size: 28_672 },
  oiseau: { name: "L'oiseau du quart d'heure", version: '1.1', publisher: 'Kévin_du_38', exe: `${PROGRAM_FILES}\\Oiseau\\oiseau.exe`, size: 238_592 },
  /** Le chrono de Kévin (`src/kevin`) : il s'efface quand son père arrive. */
  papa: { name: 'PAPA.EXE', version: '0.2', publisher: 'Kévin_du_38', exe: `${PROGRAM_FILES}\\PAPA\\papa.exe`, size: 24_576 },
} as const;
export type JunkId = keyof typeof JUNK;

const PREFIX = 'junk-';
export const nativeId = (id: JunkId): string => PREFIX + id;
/** Programme que nomme la section `xp.native` d'un fichier ; `null` si ce n'est pas l'un des nôtres. */
export const junkOf = (native: string | undefined): JunkId | null => {
  const id = native?.startsWith(PREFIX) ? native.slice(PREFIX.length) : '';
  return id in JUNK ? (id as JunkId) : null;
};

/** Barres d'outils d'Internet Explorer, de haut en bas. */
export const BARS = ['cherche', 'smiley', 'astro'] as const;
export type BarId = (typeof BARS)[number];

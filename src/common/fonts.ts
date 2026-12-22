/** Polices de Windows XP, dans l'ordre de leur dossier. */
const WINDOWS_FONTS = [
  'Arial', 'Arial Black', 'Comic Sans MS', 'Courier New', 'Franklin Gothic', 'Georgia', 'Impact', 'Lucida Console', 'Lucida Sans Unicode',
  'Marlett', 'Microsoft Sans Serif', 'Palatino Linotype', 'Symbol', 'Tahoma', 'Times New Roman', 'Trebuchet MS', 'Verdana', 'Webdings', 'Wingdings',
];
/** Polices fournies avec la simulation. */
const BUNDLED_FONTS = ['DejaVu Sans', 'Fira Sans', 'Franklin Gothic', 'PerfectDOS', 'Wine Tahoma'];

const SAMPLE = 'mmmmmwwwwwlli123';

/** Polices réellement utilisables : celles de la page, et celles de Windows que l'ordinateur possède. */
export const availableFonts = (): string[] => {
  const context = document.createElement('canvas').getContext('2d');
  const widthOf = (family: string) => {
    if (!context) return 0;
    context.font = `40px ${family}`;
    return context.measureText(SAMPLE).width;
  };
  const isInstalled = (name: string) => ['monospace', 'serif'].some((fallback) => widthOf(`"${name}", ${fallback}`) !== widthOf(fallback));
  const found = WINDOWS_FONTS.filter(isInstalled);
  return [...new Set([...found, ...BUNDLED_FONTS])].sort((a, b) => a.localeCompare(b));
};

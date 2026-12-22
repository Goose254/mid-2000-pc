/** Lecture et écriture du format RTF, pour ce que WordPad sait mettre en forme. */
import { appendText, DEFAULT_STYLE, Indent, layoutOf, NO_INDENT, Paragraph, TextRun, TextStyle } from './richText';

/** Les longueurs s'écrivent en vingtièmes de point. */
const TWIPS = 20;

const BULLET = '\\bullet';

/** Caractères 0x80 à 0x9f de Windows-1252 ; les autres sont ceux d'Unicode. */
const WINDOWS_1252 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';

const decodeByte = (code: number): string =>
  code >= 0x80 && code <= 0x9f ? WINDOWS_1252[code - 0x80] : String.fromCharCode(code);

const escapeText = (text: string): string =>
  text.replace(/[\\{}]|\t|\n|[^\x20-\x7e]/g, (character) => {
    if (character === '\t') return '\\tab ';
    if (character === '\n') return '\\line ';
    if ('\\{}'.includes(character)) return `\\${character}`;
    const code = character.charCodeAt(0);
    if (code >= 0xa0 && code <= 0xff) return `\\'${code.toString(16)}`;
    return `\\u${code > 0x7fff ? code - 0x10000 : code}?`;
  });

const indexIn = (list: string[], value: string): number => {
  const index = list.indexOf(value);
  return index === -1 ? list.push(value) - 1 : index;
};

const channels = (color: string): number[] => [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));

export const writeRtf = (paragraphs: Paragraph[]): string => {
  const fonts = [DEFAULT_STYLE.font];
  /** La couleur 0 est celle de Windows, « automatique ». */
  const colors = ['auto'];

  const writeRun = ({ text, font, size, color, bold, italic, underline }: TextRun): string => {
    const colorIndex = color === DEFAULT_STYLE.color ? 0 : indexIn(colors, color);
    return [
      `\\f${indexIn(fonts, font)}\\fs${Math.round(size * 2)}\\cf${colorIndex}`,
      bold ? '\\b' : '\\b0',
      italic ? '\\i' : '\\i0',
      underline ? '\\ul' : '\\ulnone',
      ` ${escapeText(text)}`,
    ].join('');
  };

  const length = (word: string, points: number) => (points ? `\\${word}${Math.round(points * TWIPS)}` : '');

  const body = paragraphs.map(({ align, bullet, indent = NO_INDENT, tabs = [], runs }) => {
    const list = bullet ? `{\\pntext ${BULLET}\\tab}{\\*\\pn\\pnlvlblt\\pnindent0{\\pntxtb\\'B7}}\\fi-360\\li720` : length('fi', indent.first) + length('li', indent.left);
    const layout = length('ri', indent.right) + tabs.map((tab) => length('tx', tab)).join('');
    return `\\pard${list}${layout}${{ left: '', center: '\\qc', right: '\\qr' }[align]}${runs.map(writeRun).join('')}\\par`;
  });

  const fontTable = fonts.map((font, index) => `{\\f${index}\\fnil\\fcharset0 ${font};}`).join('');
  const colorTable = colors
    .map((color) => {
      if (color === 'auto') return ';';
      const [red, green, blue] = channels(color);
      return `\\red${red}\\green${green}\\blue${blue};`;
    })
    .join('');
  return [
    `{\\rtf1\\ansi\\ansicpg1252\\deff0{\\fonttbl${fontTable}}`,
    `{\\colortbl ${colorTable}}`,
    `\\viewkind4\\uc1${body.join('\r\n')}`,
    '}',
  ].join('\r\n');
};

export const isRtf = (content: string): boolean => content.startsWith('{\\rtf');

/** Groupes dont le contenu n'est pas du texte. */
const IGNORED = new Set([
  'stylesheet', 'info', 'pict', 'object', 'header', 'headerl', 'headerr', 'footer', 'footerl', 'footerr', 'footnote',
  'pntext', 'pntxta', 'pntxtb', 'generator', 'listtable', 'listoverridetable', 'themedata', 'filetbl', 'revtbl',
]);

const SYMBOLS: Record<string, string> = {
  tab: '\t', line: '\n', emdash: '—', endash: '–', lquote: '‘', rquote: '’', ldblquote: '“', rdblquote: '”', bullet: '•',
};

type Destination = 'body' | 'fonts' | 'colors' | 'ignored';

interface Group {
  style: TextStyle;
  destination: Destination;
  /** Caractères de remplacement à sauter après `\u`. */
  skip: number;
}

export const readRtf = (content: string): Paragraph[] => {
  const fonts = new Map<number, string>();
  const colors: string[] = [];
  let fontIndex = 0;
  let color: number[] = [0, 0, 0];

  const newParagraph = (previous?: Paragraph): Paragraph => ({
    align: previous?.align ?? 'left',
    bullet: previous?.bullet ?? false,
    ...(previous?.indent && { indent: previous.indent }),
    ...(previous?.tabs && { tabs: previous.tabs }),
    runs: [],
  });
  const paragraphs: Paragraph[] = [];
  let paragraph = newParagraph();
  let group: Group = { style: { ...DEFAULT_STYLE, size: 12 }, destination: 'body', skip: 1 };
  const stack: Group[] = [];
  let toSkip = 0;

  const write = (text: string) => {
    if (toSkip > 0) {
      toSkip--;
      return;
    }
    if (group.destination === 'body') appendText(paragraph, text, group.style);
    else if (group.destination === 'fonts') fonts.set(fontIndex, (fonts.get(fontIndex) ?? '') + text);
    else if (group.destination === 'colors' && text === ';') {
      colors.push(`#${color.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`);
      color = [0, 0, 0];
    }
  };

  const setStyle = (change: Partial<TextStyle>) => {
    group.style = { ...group.style, ...change };
  };

  const setIndent = (change: Partial<Indent>) => {
    paragraph.indent = { ...(paragraph.indent ?? NO_INDENT), ...change };
  };
  /** Les puces ont leur propre retrait, que la page leur donne déjà. */
  const finish = ({ indent = NO_INDENT, tabs = [], ...rest }: Paragraph): Paragraph => ({
    ...rest,
    ...layoutOf(rest.bullet ? { ...indent, left: 0, first: 0 } : indent, tabs),
  });

  const control = (word: string, parameter: number | null) => {
    const isOn = parameter !== 0;
    if (IGNORED.has(word)) {
      group.destination = 'ignored';
      return;
    }
    if (word in SYMBOLS) {
      write(SYMBOLS[word]);
      return;
    }
    switch (word) {
      case 'fonttbl': group.destination = 'fonts'; break;
      case 'colortbl': group.destination = 'colors'; break;
      case 'red': color[0] = parameter ?? 0; break;
      case 'green': color[1] = parameter ?? 0; break;
      case 'blue': color[2] = parameter ?? 0; break;
      case 'uc': group.skip = parameter ?? 1; break;
      case 'u': {
        toSkip = 0;
        write(String.fromCharCode((parameter ?? 0) & 0xffff));
        toSkip = group.skip;
        break;
      }
      case 'f':
        if (group.destination === 'fonts') {
          fontIndex = parameter ?? 0;
          fonts.set(fontIndex, '');
        } else setStyle({ font: fonts.get(parameter ?? 0)?.replace(/;$/, '').trim() || DEFAULT_STYLE.font });
        break;
      case 'fs': setStyle({ size: (parameter ?? 24) / 2 }); break;
      case 'cf': setStyle({ color: (parameter && colors[parameter]) || DEFAULT_STYLE.color }); break;
      case 'b': setStyle({ bold: isOn }); break;
      case 'i': setStyle({ italic: isOn }); break;
      case 'ul': setStyle({ underline: isOn }); break;
      case 'ulnone': setStyle({ underline: false }); break;
      case 'plain': setStyle({ ...DEFAULT_STYLE, size: 12 }); break;
      case 'pard': Object.assign(paragraph, { align: 'left', bullet: false, indent: undefined, tabs: undefined }); break;
      case 'li': setIndent({ left: (parameter ?? 0) / TWIPS }); break;
      case 'ri': setIndent({ right: (parameter ?? 0) / TWIPS }); break;
      case 'fi': setIndent({ first: (parameter ?? 0) / TWIPS }); break;
      case 'tx': paragraph.tabs = [...(paragraph.tabs ?? []), (parameter ?? 0) / TWIPS]; break;
      case 'ql': case 'qj': paragraph.align = 'left'; break;
      case 'qc': paragraph.align = 'center'; break;
      case 'qr': paragraph.align = 'right'; break;
      case 'pnlvlblt': paragraph.bullet = true; break;
      case 'par':
        if (group.destination !== 'body') break;
        paragraphs.push(paragraph);
        paragraph = newParagraph(paragraph);
        break;
    }
  };

  // Un jeton : accolade, `\'hh`, mot de contrôle, symbole échappé, fin de ligne (ignorée) ou caractère.
  const tokens = /[{}]|\\'([0-9a-f]{2})|\\([a-z]+)(-?\d+)? ?|\\([^a-z])|[\r\n]+|([^\\{}\r\n])/gi;
  for (const [token, byte, word, parameter, symbol, character] of content.matchAll(tokens)) {
    if (token === '{') {
      stack.push(group);
      group = { ...group };
    } else if (token === '}') {
      group = stack.pop() ?? group;
      toSkip = 0;
    } else if (byte) write(decodeByte(parseInt(byte, 16)));
    else if (word) control(word, parameter === undefined ? null : Number(parameter));
    else if (symbol === '*') group.destination = 'ignored';
    else if (symbol === '~') write('\u00a0');
    else if (symbol && '\\{}'.includes(symbol)) write(symbol);
    else if (character) write(character);
  }
  // Le dernier `\par` termine le document, il n'ouvre pas un paragraphe de plus.
  if (paragraph.runs.length > 0 || paragraphs.length === 0) paragraphs.push(paragraph);
  return paragraphs.map(finish);
};

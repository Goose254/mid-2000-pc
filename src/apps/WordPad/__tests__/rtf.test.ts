import { describe, expect, it } from 'vitest';

import { formatMeasure, parseMeasure } from '../options';
import { DEFAULT_STYLE, fromText, Paragraph, toText } from '../richText';
import { isRtf, readRtf, writeRtf } from '../rtf';

describe('mesures', () => {
  it('lit et écrit dans l’unité choisie', () => {
    expect(formatMeasure(72, 'centimeters', 'fr')).toBe('2,54 cm');
    expect(parseMeasure('2,54 cm', 'inches')).toBe(72);
    expect(parseMeasure('1.5', 'inches')).toBe(108);
    expect(parseMeasure('2 pi', 'points')).toBe(24);
    expect(parseMeasure('deux', 'points')).toBeNull();
    expect(parseMeasure('', 'points')).toBeNull();
  });
});

describe('RTF', () => {
  it('retrouve ce qui a été écrit', () => {
    const paragraphs: Paragraph[] = [
      {
        align: 'center',
        bullet: false,
        runs: [
          { ...DEFAULT_STYLE, text: 'Été {2001} \\ ' },
          { ...DEFAULT_STYLE, text: 'œuvre – 日本 😀', font: 'Comic Sans MS', size: 18, bold: true, color: '#ff0000' },
        ],
      },
      { align: 'left', bullet: false, runs: [] },
      { align: 'left', bullet: true, runs: [{ ...DEFAULT_STYLE, text: 'un\tdeux\ntrois', italic: true, underline: true }] },
      { align: 'right', bullet: false, runs: [{ ...DEFAULT_STYLE, text: '12' }] },
      { align: 'left', bullet: false, indent: { left: 36, right: 18.5, first: -18 }, tabs: [72, 144.25], runs: [{ ...DEFAULT_STYLE, text: 'a\tb' }] },
    ];
    const rtf = writeRtf(paragraphs);
    expect(isRtf(rtf)).toBe(true);
    // Le fichier est de l'ASCII pur, comme ceux de WordPad.
    expect([...rtf].every((character) => character.charCodeAt(0) < 0x7f)).toBe(true);
    expect(readRtf(rtf)).toEqual(paragraphs);
  });

  it('lit un fichier de WordPad', () => {
    const rtf = [
      "{\\rtf1\\ansi\\ansicpg1252\\deff0\\deflang1036{\\fonttbl{\\f0\\fswiss\\fcharset0 Arial;}{\\f1\\fnil\\fcharset2 Symbol;}}",
      '{\\colortbl ;\\red0\\green0\\blue255;}',
      "{\\*\\generator Msftedit 5.41.15.1507;}\\viewkind4\\uc1\\pard\\cf1\\b\\f0\\fs28 L'\\'e9t\\'e9\\cf0\\b0\\fs20\\par",
      "\\pard{\\pntext\\f1\\'B7\\tab}{\\*\\pn\\pnlvlblt\\pnf1\\pnindent0{\\pntxtb\\'B7}}\\fi-720\\li720 premier\\par",
      "{\\pntext\\f1\\'B7\\tab}second\\par",
      '\\pard fin\\par',
      '}',
    ].join('\r\n');
    const paragraphs = readRtf(rtf);
    expect(toText(paragraphs)).toBe("L'été\r\npremier\r\nsecond\r\nfin");
    expect(paragraphs.map(({ bullet }) => bullet)).toEqual([false, true, true, false]);
    expect(paragraphs[0].runs[0]).toMatchObject({ bold: true, size: 14, color: '#0000ff', font: 'Arial' });
    expect(paragraphs[3].runs[0]).toMatchObject({ bold: false, size: 10, color: '#000000' });
  });

  it('ne perd rien d’un texte brut', () => {
    expect(toText(fromText('a\r\n\r\nb'))).toBe('a\r\n\r\nb');
  });
});

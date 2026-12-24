/** Lettres de 5 points sur 7, comme sur un autoradio, un Minitel ou un vieux lecteur. */

/** Cinq colonnes par lettre, deux ou trois chiffres hexadécimaux chacune ; le point du haut est le bit 0, les bits 7 et 8 passent sous la ligne. */
const GLYPHS: Record<string, string> = Object.fromEntries(
  `!00005F0000 "0007000700 #147F147F14 $242A7F2A12 %2313086462 &3649552250 '0000070000 (001C224100 )0041221C00 *14083E0814 +08083E0808
,0050300000 -0808080808 .0060600000 /2010080402 03E5149453E 100427F4000 24261514946 32141454B31 41814127F10 52745454539 63C4A494930
70171090503 83649494936 9064949291E :0036360000 ;0056360000 <0814224100 =1414141414 >0041221408 ?0201510906 @324979413E A7E1111117E
B7F49494936 C3E41414122 D7F4141221C E7F49494941 F7F09090901 G3E4149497A H7F0808087F I00417F4100 J2040413F01 K7F08142241 L7F40404040
M7F020C027F N7F0408107F O3E4141413E P7F09090906 Q3E4151215E R7F09192946 S4649494931 T01017F0101 U3F4040403F V1F2040201F W3F4038403F
X6314081463 Y0708700807 Z6151494543 [007F414100 ]0041417F00 _4040404040 a2054545478 b7F48444438 c3844444420 d384444487F e3854545418
f087E090102 g0381441441440FC h7F08040478 i00447D4000 j0801001040FD000 k7F10284400 l00417F4000 m7C04180478 n7C08040478 o3844444438 p1FC044044044038
q0380440440441FC r7C08040408 s4854545420 t043F444020 u3C4040207C v1C2040201C w3C4030403C x4428102844 y03C1401401400FC z4464544C44 |00007F0000
°0006090906 é3854565518 è3855565418 ê3856555618 ë3855545518 à2055565478 â2056555678 ç3844C44420 ù3C4142207C û3C4241227C î00467D4200
ï00457C4100 ô3846454638 ö3845444538 É7C54565544 È7C55565444 À7815161478 Ç3E41C14122 ♪60703F060C ►7F3E1C0800 ◄00081C3E7F █7F7F7F7F7F
•00183C1800 ■003E3E3E00 €143E555522 ▲0C0E0F0E0C ▼1838783818`
    .split(/\s+/)
    .map((entry) => [entry[0], entry.slice(1)])
);
const SWAPS: Record<string, string> = { '’': "'", '…': '...', '«': '"', '»': '"', Ê: 'É', Œ: 'OE', œ: 'oe' };

const WIDTH = 5;
/** Largeur d'une lettre et du blanc qui la suit. */
export const ADVANCE = WIDTH + 1;
export const HEIGHT = 7;

const letters = (text: string): string => text.replace(/[’…«»ÊŒœ]/g, (letter) => SWAPS[letter]);
export const widthOf = (text: string): number => letters(text).length * ADVANCE - 1;

/** Appelle `dot(x, y)` pour chaque point allumé du texte, à partir du coin haut gauche. */
export const eachDot = (text: string, dot: (x: number, y: number) => void): void => {
  [...letters(text)].forEach((letter, index) => {
    const glyph = GLYPHS[letter] ?? GLYPHS[letter.normalize('NFD')[0]];
    if (!glyph) return;
    const size = glyph.length / WIDTH;
    for (let column = 0; column < WIDTH; column += 1) {
      const bits = parseInt(glyph.slice(column * size, (column + 1) * size), 16);
      for (let row = 0; row < 9; row += 1) if (bits & (1 << row)) dot(index * ADVANCE + column, row);
    }
  });
};

/** Écrit le texte, un carré par point. */
export const writeDots = (pen: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, scale = 1): void => {
  pen.fillStyle = color;
  eachDot(text, (column, row) => pen.fillRect(x + column * scale, y + row * scale, scale, scale));
};

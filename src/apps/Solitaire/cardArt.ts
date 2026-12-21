/** Dessin des cartes, en SVG : le même sert au tapis et à la cascade finale. */
import { Card, isRed, rankOf, suitOf } from './game';

export const CARD_WIDTH = 71;
export const CARD_HEIGHT = 96;

const RED = '#d40000';
const BLACK = '#000';
/** Trèfle, carreau, cœur, pique : tracés de 10 × 10 centrés sur l'origine. */
const SUIT_SHAPES = [
  '<circle cx="0" cy="-2.5" r="2.4"/><circle cx="-2.6" cy="1" r="2.4"/><circle cx="2.6" cy="1" r="2.4"/><path d="M-.8-1h1.600L.7 2 2 5h-4L-.7 2z"/>',
  '<path d="M0-5.200Q1.6-2 4 0 1.6 2 0 5.2-1.6 2-4 0-1.6-2 0-5.200z"/>',
  '<path d="M0 5C-1.5 2.5-4.8.5-4.8-2.2-4.8-5.5-.9-5.6 0-2.8.9-5.6 4.8-5.5 4.8-2.2 4.8.5 1.5 2.5 0 5z"/>',
  '<path d="M0-5C1.2-2.6 4.8-.8 4.8 1.700c0 2.6-3.4 2.8-4.2.9L1.8 5h-3.600L-.6 2.600c-.8 1.9-4.2 1.7-4.2-.9C-4.8-.8-1.2-2.6 0-5z"/>',
];

const suit = (index: number, x: number, y: number, size: number, isFlipped = false): string =>
  `<g transform="translate(${x} ${y}) scale(${(isFlipped ? -1 : 1) * (size / 10)})">${SUIT_SHAPES[index]}</g>`;

const [LEFT, MIDDLE, RIGHT] = [22.5, 35.5, 48.5];
/** Moitié haute des points de chaque carte ; le reste s'en déduit par symétrie. */
const PIPS: Record<number, { mirrored: [number, number][]; centered: [number, number][] }> = {
  2: { mirrored: [[MIDDLE, 18]], centered: [] },
  3: { mirrored: [[MIDDLE, 18]], centered: [[MIDDLE, 48]] },
  4: { mirrored: [[LEFT, 18], [RIGHT, 18]], centered: [] },
  5: { mirrored: [[LEFT, 18], [RIGHT, 18]], centered: [[MIDDLE, 48]] },
  6: { mirrored: [[LEFT, 18], [RIGHT, 18]], centered: [[LEFT, 48], [RIGHT, 48]] },
  7: { mirrored: [[LEFT, 18], [RIGHT, 18]], centered: [[LEFT, 48], [RIGHT, 48], [MIDDLE, 33]] },
  8: { mirrored: [[LEFT, 18], [RIGHT, 18], [MIDDLE, 33]], centered: [[LEFT, 48], [RIGHT, 48]] },
  9: { mirrored: [[LEFT, 18], [RIGHT, 18], [LEFT, 38], [RIGHT, 38]], centered: [[MIDDLE, 48]] },
  10: { mirrored: [[LEFT, 18], [RIGHT, 18], [LEFT, 38], [RIGHT, 38], [MIDDLE, 28]], centered: [] },
};

const pips = (rank: number, suitIndex: number): string => {
  const { mirrored, centered } = PIPS[rank];
  return [
    ...mirrored.flatMap(([x, y]) => [suit(suitIndex, x, y, 13), suit(suitIndex, x, CARD_HEIGHT - y, 13, true)]),
    ...centered.map(([x, y]) => suit(suitIndex, x, y, 13)),
  ].join('');
};

/** Buste d'une figure, dans la moitié haute du cadre ; il se répète tête-bêche. */
const portrait = (rank: number, suitIndex: number): string => {
  const isRedSuit = suitIndex === 1 || suitIndex === 2;
  const [main, second] = isRedSuit ? ['#d8242a', '#24409c'] : ['#24409c', '#d8242a'];
  const gold = '#f6c81e';
  const hair = ['#5a3412', '#e2a52c', '#e2a52c', '#5a3412'][suitIndex];
  const line = 'stroke="#1a1a1a" stroke-width=".7" stroke-linejoin="round"';
  const face = `<path d="M30 22.500h11v8.500q-1 5-5.5 6.5-4.5-1.5-5.5-6.500z" fill="#ffe3c8" ${line}/><path d="M31.8 25.500h2.700m2 0h2.700M35.5 26v3.500h-1.2" fill="none" ${line}/><circle cx="33.2" cy="27" r=".7"/><circle cx="37.9" cy="27" r=".7"/><path d="M34 32h3" stroke="#c0282c" stroke-width="1.1"/>`;
  const robe = `<path d="M15 48q0-9 9-11.500l6-1.5 5.5 4 5.5-4 6 1.500q9 2.5 9 11.500z" fill="${main}" ${line}/><path d="M31 36l4.5 4 4.5-4 2 12H29z" fill="${gold}" ${line}/><path d="M33 40l2.5 2 2.5-2 1 8h-7z" fill="${second}" ${line}/><path d="M18 48q0-6 5-8.500l2.5 8.500zM53 48q0-6-5-8.500L45.5 48z" fill="#fff" ${line}/><path d="M20.5 44.500h2m-1-1v2m27-1h2m-1-1v2" stroke="${main}" stroke-width=".8"/>`;

  if (rank === 11) {
    return `${robe}<path d="M27.5 20.500q-2 9 .5 13.500l3 .8-1-13zM43.5 20.500q2 9-.5 13.500l-3 .8 1-13z" fill="${hair}" ${line}/>${face}<path d="M25.5 22q-1-9 10-9t10 9q-10-3.5-20 0z" fill="${main}" ${line}/><path d="M26 19.500q9.5-3 19 0v2.800q-9.5-3-19 0z" fill="${gold}" ${line}/><path d="M43 15q6-4 9 .5-1.5 5-7 3.500z" fill="#fff" ${line}/><path d="M18.5 47V16l2-3 2 3v31z" fill="${gold}" ${line}/>`;
  }
  if (rank === 12) {
    return `${robe}<path d="M28 18q-6 8-3 19l6-1.500V20zM43 18q6 8 3 19l-6-1.500V20z" fill="${hair}" ${line}/>${face}<path d="M26 21l-1.5-8 5 4 2.5-5.5 3.5 5 3.5-5 2.5 5.5 5-4L45 21q-9.5-3-19 0z" fill="${gold}" ${line}/><circle cx="35.5" cy="18.5" r="1.3" fill="${main}"/><circle cx="30.5" cy="18.8" r="1" fill="${second}"/><circle cx="40.5" cy="18.8" r="1" fill="${second}"/><path d="M20 42V31" stroke="#2f7d32" stroke-width="1.2"/><g fill="${second}" ${line}><circle cx="20" cy="26.5" r="2"/><circle cx="17.7" cy="28.5" r="2"/><circle cx="22.3" cy="28.5" r="2"/><circle cx="20" cy="30.5" r="2"/></g><circle cx="20" cy="28.5" r="1.2" fill="${gold}"/>`;
  }
  return `${robe}<path d="M27.5 21q-2 8 1 13l3 1V21zM43.5 21q2 8-1 13l-3 1V21z" fill="${hair}" ${line}/>${face}<path d="M29.5 30q0 9 6 11.5 6-2.5 6-11.5-2 2.5-3.5 1.2-2.5-1.2-5 0Q31.5 32.5 29.5 30z" fill="${hair}" ${line}/><path d="M34 33.300h3" stroke="#c0282c" stroke-width="1.1"/><path d="M25.5 21.500l-1-10 5 3.5 1.5-3h2.500l2-2.5 2 2.500H40l1.5 3 5-3.5-1 10q-10-2.5-20 0z" fill="${gold}" ${line}/><path d="M27 17.500q8.5-2 17 0" stroke="${main}" stroke-width="2" fill="none"/><path d="M50.5 47V20h-2.500v-2h2.500v-5h2v5H55v2h-2.500v27z" fill="#c9d3e4" ${line}/>`;
};

const wrap = (content: string, background = '#fff'): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}"><rect x=".5" y=".5" width="70" height="95" rx="3" fill="${background}" stroke="#000"/>${content}</svg>`;

const toUrl = (svg: string): string => `data:image/svg+xml,${encodeURIComponent(svg)}`;

/** Face d'une carte. `letters` donne les initiales du valet, de la dame et du roi. */
const drawFace = (card: Card, letters: string): string => {
  const rank = rankOf(card);
  const suitIndex = suitOf(card);
  const color = isRed(card) ? RED : BLACK;
  const label = rank === 1 ? 'A' : rank > 10 ? letters[rank - 11] : String(rank);
  const corner = `<text x="7" y="13" text-anchor="middle" font-family="Arial,'Liberation Sans',sans-serif" font-weight="bold" font-size="${label.length > 1 ? 11 : 13}"${label.length > 1 ? ' textLength="10" lengthAdjust="spacingAndGlyphs"' : ''}>${label}</text>${suit(suitIndex, 7, 19.5, 8)}`;
  let middle: string;
  if (rank === 1) {
    middle = suit(suitIndex, MIDDLE, 48, suitIndex === 3 ? 34 : 18);
  } else if (rank <= 10) {
    middle = pips(rank, suitIndex);
  } else {
    const half = `<g>${portrait(rank, suitIndex)}</g>${suit(suitIndex, rank === 11 ? 47.5 : 20.5, rank === 12 ? 17 : 27, 8)}`;
    middle = `<rect x="14" y="9.5" width="43" height="77" fill="#fff" stroke="#2a4ab0" stroke-width=".8"/>${half}<g transform="rotate(180 35.5 48)">${half}</g>`;
  }
  return wrap(`<g fill="${color}">${corner}<g transform="rotate(180 35.5 48)">${corner}</g>${middle}</g>`);
};

const repeat = (stepX: number, stepY: number, tile: (x: number, y: number, row: number) => string): string => {
  let content = '';
  for (let y = 0, row = 0; y < CARD_HEIGHT; y += stepY, row++) {
    for (let x = 0; x < CARD_WIDTH; x += stepX) content += tile(x, y, row);
  }
  return content;
};

/** Fond d'une carte : un motif rogné par une marge blanche. */
const framed = (background: string, content: string): string =>
  wrap(
    `<clipPath id="c"><rect x="4" y="4" width="63" height="88" rx="1"/></clipPath><g clip-path="url(#c)"><rect width="71" height="96" fill="${background}"/>${content}</g>`
  );

const weave = (dark: string, light: string): string =>
  framed(dark, repeat(6, 6, (x, y) => `<path d="M${x} ${y + 3}l3-3 3 3-3 3z" fill="none" stroke="${light}"/><rect x="${x + 2.5}" y="${y + 2.5}" width="1" height="1" fill="#fff"/>`));

const leaves = (background: string, leaf: string): string =>
  framed(
    background,
    repeat(16, 16, (x, y, row) => `<g transform="translate(${x + (row % 2) * 8} ${y + 8}) rotate(${row % 2 ? 40 : -40})"><path d="M0-7Q5-2 0 6-5-2 0-7z" fill="${leaf}"/><path d="M0-6V8" stroke="${background}" stroke-width=".8"/></g>`)
  );

const STARS = [[12, 14], [26, 9], [45, 20], [58, 12], [16, 34], [36, 30], [56, 38], [10, 52], [60, 56], [30, 16]];

/** Les douze dos de cartes. */
const BACKS: (() => string)[] = [
  () => weave('#1a3a9c', '#8fb0f4'),
  () => weave('#a01818', '#f2a0a0'),
  // Poissons
  () => framed('#0f5a8c', `${repeat(22, 18, (x, y, row) => { const left = x + (row % 2) * 11; return `<path d="M${left} ${y + 9}q6-6 12 0l4-3v6l-4-3q-6 6-12 0z" fill="${row % 2 ? '#ffb020' : '#ff6a3a'}"/><circle cx="${left + 3}" cy="${y + 8.5}" r=".8"/>`; })}`),
  // Coquillage
  () => framed('#e8c890', `<path d="M35.5 72Q8 62 12 40q4-16 23.5-18Q55 24 59 40q4 22-23.5 32z" fill="#fff4e4" stroke="#b06a3c" stroke-width="1.5"/><path d="M35.5 72V22M35.5 72L24 25M35.5 72L47 25M35.5 72L15 34M35.5 72L56 34" stroke="#d08858" fill="none"/><path d="M28 72h15l-3 6h-9z" fill="#f2b48c" stroke="#b06a3c"/>`),
  // Château la nuit
  () => framed('#101848', `${STARS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#fff"/>`).join('')}<circle cx="52" cy="24" r="8" fill="#ffeeb0"/><path d="M4 92V74q14-10 28-6t35-4v28z" fill="#1d3a2a"/><path d="M18 74V50h4v4h4v-4h4v4h12v-4h4v4h4v-4h4v24z" fill="#4a5078"/><path d="M27 50V36l5-8 5 8v14z" fill="#5c648e"/><path d="M26 36l6-10 6 10z" fill="#a02828"/><path d="M32 74v-8q4-6 8 0v8zM30.5 40h3v5h-3zM22 60h3v5h-3zM47 60h3v5h-3z" fill="#ffd860"/>`),
  // Plage
  () => framed('#58b8f0', `<circle cx="54" cy="18" r="8" fill="#ffe860"/><path d="M4 56h63v18H4z" fill="#1878b8"/><path d="M4 70q30-8 63 4v18H4z" fill="#f4dc98"/><path d="M27 80Q22 56 34 36l3 1Q26 58 32 80z" fill="#8a5a28"/><path d="M35 37q-12-10-22 2 12-5 22-2zM35 37Q28 22 14 26q12 2 21 11zM35 37q0-14 14-14-10 5-14 14zM35 37q12-8 20 4-9-6-20-4zM35 37q8 4 8 15-5-9-8-15z" fill="#2c8a34"/>`),
  () => leaves('#143c78', '#5a9ae0'),
  () => leaves('#1c5a28', '#78c060'),
  // Roses
  () => framed('#f8e8ec', repeat(21, 22, (x, y, row) => { const left = x + 8 + (row % 2) * 10; return `<path d="M${left} ${y + 12}q-7 4-8 8 6 0 8-8 2 8 8 8-1-4-8-8z" fill="#3c8a40"/><circle cx="${left}" cy="${y + 9}" r="6" fill="#d8305c"/><path d="M${left - 3} ${y + 9}a3 3 0 1 1 3 3 2 2 0 0 1-1-3" fill="none" stroke="#fbb8cc" stroke-width="1.2"/>`; })),
  // Robot
  () => framed('#8890a8', `<rect x="22" y="18" width="27" height="20" rx="3" fill="#d8dce8" stroke="#303848" stroke-width="1.5"/><circle cx="30" cy="27" r="3.5" fill="#ff3020"/><circle cx="41" cy="27" r="3.5" fill="#ff3020"/><path d="M29 34h13M35.5 18v-6" stroke="#303848" stroke-width="1.5"/><circle cx="35.5" cy="11" r="2" fill="#ffd020"/><rect x="18" y="42" width="35" height="28" rx="3" fill="#c0c6d8" stroke="#303848" stroke-width="1.5"/><rect x="24" y="48" width="23" height="9" fill="#203050"/><path d="M26 53l4-3 4 4 5-5 6 4" stroke="#40ff60" fill="none"/><circle cx="27" cy="63" r="2" fill="#ffd020"/><circle cx="35.5" cy="63" r="2" fill="#40c040"/><circle cx="44" cy="63" r="2" fill="#4080ff"/><path d="M18 48h-7v16M53 48h7v16M27 70v14M44 70v14" stroke="#606880" stroke-width="4" fill="none"/>`),
  // Carte dans la manche
  () => framed('#702048', `<path d="M20 92V60q0-6 6-6h20q6 0 6 6v32z" fill="#202028"/><path d="M20 70h32v6H20z" fill="#fff"/><circle cx="26" cy="82" r="1.5" fill="#f6c81e"/><g transform="rotate(-8 36 40)"><rect x="24" y="16" width="25" height="36" rx="2" fill="#fff" stroke="#000"/><g fill="${RED}">${suit(2, 36.5, 34, 16)}</g></g><path d="M27 60V44q3-3 5 0v8q2-4 5-1 3-3 5 1 3-1 4 2v8q-4 9-10 9-7 0-9-11z" fill="#ffd8b8" stroke="#8a5030"/>`),
  // Colline
  () => framed('#4890f0', `<path d="M4 50q8-4 14-2t12-4 14 3 23-5v50H4z" fill="#4c9a2c"/><path d="M4 62q24-18 63-4v34H4z" fill="#6cb838"/><g fill="#fff" opacity=".9"><ellipse cx="20" cy="22" rx="11" ry="4"/><ellipse cx="26" cy="19" rx="7" ry="4"/><ellipse cx="50" cy="32" rx="12" ry="3.5"/><ellipse cx="46" cy="29" rx="6" ry="3.5"/></g>`),
];

export const BACK_COUNT = BACKS.length;

const cache = new Map<string, string>();
const cached = (key: string, create: () => string): string => {
  const known = cache.get(key);
  if (known) return known;
  const url = toUrl(create());
  cache.set(key, url);
  return url;
};

export const faceUrl = (card: Card, letters: string): string => cached(`${card}${letters}`, () => drawFace(card, letters));
export const backUrl = (index: number): string => cached(`dos${index}`, BACKS[index] ?? BACKS[0]);

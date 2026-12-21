/**
 * Dessin du Setup sur son canvas 640 × 400 : fonctions pures, qui reçoivent
 * l'état à montrer. Chacune ajoute ses zones cliquables à `hotspots`, pour la
 * souris et le doigt que le vrai Setup ne connaissait pas.
 */
import { BiosField, MAIN_MENU, SubMenu } from '@/common/bios/menus';
import { CmosValues, valueKey } from '@/common/bios/cmos';

export const WIDTH = 640;
export const HEIGHT = 400;
const FONT = "16px 'PerfectDOS'";

const COLORS = {
  background: '#0000AA',
  border: '#FFFFFF',
  text: '#FFFFFF',
  label: '#FFFF55',
  highlight: '#AA0000',
  shadow: '#000000',
} as const;

const SUB_Y_START = 78;
const SUB_LINE_H = 16;
const SUB_LEFT_LABEL_X = 28;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Ce que fait un clic : une touche, ou un choix. */
export type HotspotAction =
  | { kind: 'key'; key: string }
  | { kind: 'menu'; col: number; row: number }
  | { kind: 'field'; index: number; part: number | null }
  | { kind: 'option'; index: number };

export interface Hotspot {
  x: number;
  y: number;
  width: number;
  height: number;
  action: HotspotAction;
}

/** Boîte ouverte par-dessus la page. */
export type Prompt =
  | { kind: 'confirm'; message: string; isYesDefault: boolean; onYes: () => void }
  | { kind: 'password'; title: string; onEnter: (password: string) => void; buffer: string }
  | { kind: 'options'; title: string; options: string[]; index: number; onChoose: (index: number) => void }
  | { kind: 'message'; lines: string[] };

// ---------------------------------------------------------------------------
// Helpers de mise en page des sous-menus
// ---------------------------------------------------------------------------

interface PositionedField {
  field: BiosField;
  col: number;
  y: number;
  labelX: number;
  valueX: number;
  selectable: boolean;
}

/** Calcule la position (x, y) de chaque champ d'un sous-menu. */
function layoutFields(sub: SubMenu): PositionedField[] {
  const rLabelX = sub.rightLabelX ?? 336;
  const rValueX = sub.rightValueX ?? 520;
  const cursors = [SUB_Y_START, SUB_Y_START];
  const out: PositionedField[] = [];

  for (const field of sub.fields) {
    const col = field.col ?? 0;
    if (field.gap) cursors[col] += field.gap * SUB_LINE_H;
    const y = cursors[col];
    cursors[col] += SUB_LINE_H;
    out.push({
      field,
      col,
      y,
      labelX: col === 0 ? SUB_LEFT_LABEL_X : rLabelX,
      valueX: col === 0 ? sub.leftValueX : rValueX,
      selectable: field.kind !== 'display',
    });
  }
  return out;
}

/** Liste ordonnée des champs sélectionnables (utilisée pour la navigation). */
export function selectableFields(sub: SubMenu): PositionedField[] {
  return layoutFields(sub).filter((p) => p.selectable);
}

/** Renvoie le nouvel index sélectionné après un déplacement directionnel. */
export function navigateFields(
  sub: SubMenu,
  currentIndex: number,
  dir: 'up' | 'down' | 'left' | 'right',
): number {
  const pos = selectableFields(sub);
  if (pos.length === 0) return 0;
  const cur = pos[currentIndex] ?? pos[0];
  const cols: PositionedField[][] = [
    pos.filter((p) => p.col === 0),
    pos.filter((p) => p.col === 1),
  ];

  let target = cur;
  if (dir === 'up' || dir === 'down') {
    const colList = cols[cur.col];
    const row = colList.indexOf(cur);
    const nextRow = dir === 'up'
      ? (row - 1 + colList.length) % colList.length
      : (row + 1) % colList.length;
    target = colList[nextRow];
  } else {
    const targetCol = dir === 'left' ? 0 : 1;
    const list = cols[targetCol];
    if (list.length > 0) {
      // On rejoint la ligne verticalement la plus proche dans la colonne visée.
      target = list.reduce(
        (best, p) => (Math.abs(p.y - cur.y) < Math.abs(best.y - cur.y) ? p : best),
        list[0],
      );
    }
  }
  return pos.indexOf(target);
}

const pad2 = (value: number): string => String(value).padStart(2, '0');

/** Morceaux d'une valeur ; ceux qui portent un numéro se règlent séparément. */
type ValuePiece = { text: string; part?: number };

const valuePieces = (field: BiosField, values: CmosValues, submenuId: string, clock: Date): ValuePiece[] => {
  switch (field.kind) {
    case 'enum':
      return [{ text: `[${field.options[values[valueKey(submenuId, field.id)] ?? field.opt]}]` }];
    case 'display':
      return [{ text: field.value }];
    case 'date':
      return [
        { text: `${WEEKDAYS[clock.getDay()]}, ` },
        { text: MONTHS[clock.getMonth()], part: 0 },
        { text: ' ' },
        { text: pad2(clock.getDate()), part: 1 },
        { text: ' ' },
        { text: String(clock.getFullYear()), part: 2 },
      ];
    case 'time':
      return [
        { text: pad2(clock.getHours()), part: 0 },
        { text: ' : ' },
        { text: pad2(clock.getMinutes()), part: 1 },
        { text: ' : ' },
        { text: pad2(clock.getSeconds()), part: 2 },
      ];
  }
};

type Context = CanvasRenderingContext2D;

const drawCentered = (ctx: Context, text: string, y: number): void =>
  ctx.fillText(text, Math.round((WIDTH - ctx.measureText(text).width) / 2), y);

/** Titre et bordure double, communs à tous les écrans. */
const drawChrome = (ctx: Context, subtitle?: string): void => {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.font = FONT;
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = COLORS.text;
  drawCentered(ctx, 'CMOS Setup Utility - Copyright (C) 1984-2005 Award Software', 20);
  if (subtitle) drawCentered(ctx, subtitle, 48);

  ctx.fillStyle = COLORS.border;
  ctx.fillRect(0, 30, WIDTH, 1);
  ctx.fillRect(0, 30, 2, HEIGHT - 35);
  ctx.fillRect(WIDTH - 2, 30, 2, HEIGHT - 35);
  ctx.fillRect(0, HEIGHT - 5, WIDTH, 1);
  ctx.fillRect(3, 32, WIDTH - 6, 1);
  ctx.fillRect(3, 32, 2, HEIGHT - 39);
  ctx.fillRect(WIDTH - 5, 32, 2, HEIGHT - 39);
  ctx.fillRect(3, HEIGHT - 7, WIDTH - 6, 1);
};

/** Légende d'une touche, qui l'actionne aussi quand on clique dessus. */
const drawKeyHint = (ctx: Context, hotspots: Hotspot[], text: string, x: number, y: number, key?: string): void => {
  ctx.fillStyle = COLORS.text;
  ctx.fillText(text, x, y);
  if (key) {
    hotspots.push({ x, y: y - 14, width: ctx.measureText(text).width, height: 18, action: { kind: 'key', key } });
  }
};

export const drawMainMenu = (ctx: Context, hotspots: Hotspot[], selCol: number, selRow: number): void => {
  drawChrome(ctx);
  const columnGap = WIDTH / 2;

  MAIN_MENU.forEach((column, col) => {
    column.forEach((item, row) => {
      const x = 25 + col * columnGap;
      const y = 70 + row * 30;
      const isSelected = col === selCol && row === selRow;
      const hasSubmenu = item.kind === 'submenu';
      const width = ctx.measureText(item.label).width;

      if (isSelected) {
        ctx.fillStyle = COLORS.highlight;
        ctx.fillRect(hasSubmenu ? x - 2 : x + 14, y - 14, width + (hasSubmenu ? 20 : 4), 19);
      }
      ctx.fillStyle = isSelected ? COLORS.text : COLORS.label;
      ctx.fillText(item.label, x + 16, y);
      if (hasSubmenu) {
        const arrow = new Path2D();
        arrow.moveTo(x, y - 10);
        arrow.lineTo(x + 8, y - 5);
        arrow.lineTo(x, y);
        ctx.fill(arrow);
      }
      hotspots.push({ x, y: y - 20, width: width + 20, height: 30, action: { kind: 'menu', col, row } });
    });
  });

  ctx.fillStyle = COLORS.label;
  drawCentered(ctx, MAIN_MENU[selCol][selRow].description, 366);

  ctx.fillStyle = COLORS.border;
  ctx.fillRect(3, HEIGHT - 70, WIDTH - 6, 1);
  ctx.fillRect(3, HEIGHT - 118, WIDTH - 6, 1);
  ctx.fillRect(columnGap - 1, 32, 2, HEIGHT - 150);

  drawKeyHint(ctx, hotspots, 'Esc : Quit', 15, 303, 'Escape');
  drawKeyHint(ctx, hotspots, 'F10 : Save & Exit Setup', 15, 320, 'F10');
  drawKeyHint(ctx, hotspots, '↑ ↓ → ← : Select Item', columnGap + 15, 303);
  drawKeyHint(ctx, hotspots, 'F6/F7 : Load Defaults', columnGap + 15, 320, 'F7');
};

export const drawSubMenu = (
  ctx: Context,
  hotspots: Hotspot[],
  submenu: SubMenu,
  values: CmosValues,
  selectedIndex: number,
  selectedPart: number,
  clock: Date
): void => {
  drawChrome(ctx, submenu.title);

  let fieldIndex = 0;
  for (const { field, labelX, valueX, y, selectable } of layoutFields(submenu)) {
    const index = selectable ? fieldIndex++ : -1;
    const isSelected = index === selectedIndex;

    if (isSelected) {
      ctx.fillStyle = COLORS.highlight;
      ctx.fillRect(labelX - 4, y - 12, ctx.measureText(field.label).width + 8, 15);
    }
    ctx.fillStyle = COLORS.text;
    ctx.fillText(field.label, labelX, y);

    let x = valueX;
    for (const { text, part } of valuePieces(field, values, submenu.id, clock)) {
      const width = ctx.measureText(text).width;
      if (isSelected && (field.kind === 'enum' || part === selectedPart)) {
        ctx.fillStyle = COLORS.highlight;
        ctx.fillRect(x - 2, y - 12, width + 4, 15);
      }
      ctx.fillStyle = COLORS.text;
      ctx.fillText(text, x, y);
      if (selectable) {
        hotspots.push({ x, y: y - 12, width, height: 16, action: { kind: 'field', index, part: part ?? null } });
      }
      x += width;
    }
    if (selectable) {
      hotspots.push({ x: labelX - 4, y: y - 12, width: x - labelX, height: 16, action: { kind: 'field', index, part: null } });
    }
  }

  ctx.fillStyle = COLORS.border;
  ctx.fillRect(3, 344, WIDTH - 6, 1);
  drawKeyHint(ctx, hotspots, '↑↓→←:Move', 12, 362);
  drawKeyHint(ctx, hotspots, 'Enter:Select', 116, 362, 'Enter');
  drawKeyHint(ctx, hotspots, '+/-/PU/PD:Value', 234, 362, '+');
  drawKeyHint(ctx, hotspots, 'F10:Save', 378, 362, 'F10');
  drawKeyHint(ctx, hotspots, 'ESC:Exit', 468, 362, 'Escape');
  drawKeyHint(ctx, hotspots, 'F1:Help', 556, 362, 'F1');
  drawKeyHint(ctx, hotspots, 'F5:Previous Values', 12, 382, 'F5');
  drawKeyHint(ctx, hotspots, 'F6:Fail-Safe Defaults', 204, 382, 'F6');
  drawKeyHint(ctx, hotspots, 'F7:Optimized Defaults', 432, 382, 'F7');
};

/** Cadre blanc et ombre noire d'une boîte ; retourne son coin. */
const drawBox = (ctx: Context, width: number, height: number): { x: number; y: number } => {
  const x = Math.round((WIDTH - width) / 2);
  const y = Math.round((HEIGHT - height) / 2);
  ctx.fillStyle = COLORS.shadow;
  ctx.fillRect(x + 6, y + 6, width, height);
  ctx.fillStyle = COLORS.border;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(x + 2, y + 2, width - 4, height - 4);
  return { x, y };
};

/** Boîte de saisie masquée, aussi montrée par l'écran de démarrage. */
export const drawPasswordBox = (ctx: Context, title: string, length: number): void => {
  const { y } = drawBox(ctx, 280, 66);
  ctx.fillStyle = COLORS.label;
  drawCentered(ctx, title, y + 26);
  ctx.fillStyle = COLORS.text;
  drawCentered(ctx, `${'*'.repeat(length)}_`, y + 50);
};

/** Dessine une boîte. Elle capte tout : les zones de la page en dessous disparaissent. */
export const drawPrompt = (ctx: Context, hotspots: Hotspot[], prompt: Prompt): void => {
  ctx.font = FONT;
  hotspots.length = 0;
  const elsewhere: Hotspot = { x: 0, y: 0, width: WIDTH, height: HEIGHT, action: { kind: 'key', key: 'Escape' } };

  switch (prompt.kind) {
    case 'confirm': {
      const text = `${prompt.message} (Y/N)? ${prompt.isYesDefault ? 'Y' : 'N'}`;
      const width = ctx.measureText(text).width + 44;
      const { x, y } = drawBox(ctx, width, 48);
      ctx.fillStyle = COLORS.label;
      drawCentered(ctx, text, y + 30);
      // Un clic dans la boîte : « Y » à gauche, « N » à droite, comme (Y/N).
      hotspots.push({ x, y, width: width / 2, height: 48, action: { kind: 'key', key: 'y' } });
      break;
    }
    case 'password':
      drawPasswordBox(ctx, prompt.title, prompt.buffer.length);
      return;
    case 'message': {
      const width = Math.max(...prompt.lines.map((line) => ctx.measureText(line).width)) + 44;
      const { y } = drawBox(ctx, width, prompt.lines.length * 18 + 28);
      ctx.fillStyle = COLORS.label;
      prompt.lines.forEach((line, index) => drawCentered(ctx, line, y + 28 + index * 18));
      break;
    }
    case 'options': {
      const { title, options, index: selected } = prompt;
      const width = Math.max(ctx.measureText(title).width, 170, ...options.map((option) => ctx.measureText(option).width + 60)) + 40;
      const height = options.length * 18 + 72;
      const { x, y } = drawBox(ctx, width, height);
      ctx.fillStyle = COLORS.label;
      drawCentered(ctx, title, y + 22);
      ctx.fillStyle = COLORS.border;
      ctx.fillRect(x, y + 30, width, 1);
      ctx.fillRect(x, y + height - 30, width, 1);
      options.forEach((option, index) => {
        const lineY = y + 48 + index * 18;
        const dots = '.'.repeat(Math.max(2, 14 - option.length));
        ctx.fillStyle = index === selected ? COLORS.highlight : COLORS.background;
        ctx.fillRect(x + 14, lineY - 13, width - 28, 16);
        ctx.fillStyle = COLORS.text;
        ctx.fillText(`${option} ${dots}`, x + 20, lineY);
        ctx.fillText(index === selected ? '[■]' : '[ ]', x + width - 46, lineY);
        hotspots.push({ x, y: lineY - 14, width, height: 18, action: { kind: 'option', index } });
      });
      ctx.fillStyle = COLORS.text;
      drawCentered(ctx, 'ENTER:Accept  ESC:Abort', y + height - 11);
      break;
    }
  }
  hotspots.push(elsewhere);
};

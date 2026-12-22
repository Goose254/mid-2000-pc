import type { Rect } from './geometry';

/** Ce qui décide de la place des lettres dans un champ. */
const TEXT_STYLE = [
  'boxSizing', 'width', 'height', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'borderStyle',
  'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'fontFamily', 'fontSize', 'fontStyle', 'fontWeight', 'letterSpacing',
  'wordSpacing', 'lineHeight', 'tabSize', 'textAlign', 'textIndent', 'textTransform', 'overflowWrap', 'wordBreak',
] as const;

const isTextField = (element: Element): element is HTMLInputElement | HTMLTextAreaElement =>
  element instanceof HTMLTextAreaElement || (element instanceof HTMLInputElement && element.selectionStart !== null);

/**
 * Place du curseur de texte à l'écran, ou `null`. Un champ ne la donne pas : son
 * texte est recomposé dans `scratch`, un document que personne ne regarde.
 */
export const caretRect = (scratch: Document): Rect | null => {
  const field = document.activeElement;
  if (!field) return null;
  if (!isTextField(field)) {
    const selection = (field as HTMLElement).isContentEditable ? getSelection() : null;
    if (!selection?.focusNode) return null;
    const range = document.createRange();
    range.setStart(selection.focusNode, selection.focusOffset);
    const own = range.getClientRects()[0];
    // Ligne vide : le curseur est au début du paragraphe.
    const node = selection.focusNode;
    const { x, y, height } = own ?? (node instanceof Element ? node : node.parentElement!).getBoundingClientRect();
    return { x, y, width: 1, height: own ? height : Math.min(height, 20) };
  }

  const style = getComputedStyle(field);
  const copy = scratch.createElement('div');
  for (const name of TEXT_STYLE) copy.style[name] = style[name];
  const isArea = field instanceof HTMLTextAreaElement;
  Object.assign(copy.style, { position: 'fixed', left: '0', top: '0', visibility: 'hidden', whiteSpace: isArea ? style.whiteSpace : 'pre' });
  const at = (field.selectionDirection === 'backward' ? field.selectionStart : field.selectionEnd) ?? 0;
  const mark = scratch.createElement('span');
  mark.textContent = '\u200b';
  const shown = field.type === 'password' ? '•'.repeat(field.value.length) : field.value;
  copy.append(shown.slice(0, at), mark, shown.slice(at));
  scratch.body.append(copy);
  const spot = mark.getBoundingClientRect();
  copy.remove();

  const box = field.getBoundingClientRect();
  // Un champ d'une ligne centre son texte en hauteur.
  const y = isArea ? spot.top - field.scrollTop : (box.height - spot.height) / 2;
  return { x: Math.round(box.left + spot.left - field.scrollLeft), y: Math.round(box.top + y), width: 1, height: Math.round(spot.height) };
};

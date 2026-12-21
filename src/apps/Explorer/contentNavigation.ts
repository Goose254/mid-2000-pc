/** Déplacement au clavier dans la zone de contenu (fonctions pures, sans DOM). */

export interface ItemBox {
  key: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

export type ArrowKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

export const isArrowKey = (key: string): key is ArrowKey =>
  ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key);

/**
 * Voisin d'un élément dans la direction d'une flèche, d'après les positions à
 * l'écran : la rangée (ou la colonne) la plus proche, puis l'élément le mieux
 * aligné. `null` au bord.
 */
export const neighbourBox = (boxes: ItemBox[], currentKey: string, arrow: ArrowKey): string | null => {
  const current = boxes.find((box) => box.key === currentKey);
  if (!current) return null;
  const isVertical = arrow === 'ArrowUp' || arrow === 'ArrowDown';
  const sign = arrow === 'ArrowUp' || arrow === 'ArrowLeft' ? -1 : 1;

  let best: { key: string; along: number; across: number } | null = null;
  for (const box of boxes) {
    const dx = box.left + box.width / 2 - (current.left + current.width / 2);
    const dy = box.top + box.height / 2 - (current.top + current.height / 2);
    const along = sign * (isVertical ? dy : dx);
    const across = Math.abs(isVertical ? dx : dy);
    // Une flèche horizontale reste sur sa rangée.
    if (along < 2 || (!isVertical && across > current.height / 2)) continue;
    if (!best || along < best.along - 2 || (along < best.along + 2 && across < best.across)) {
      best = { key: box.key, along, across };
    }
  }
  return best?.key ?? null;
};

/**
 * Élément dont le nom commence par le texte tapé, en cherchant après `from` puis
 * depuis le début. Une même lettre répétée passe au suivant qui commence par elle.
 */
export const findByPrefix = (labels: string[], typed: string, from: number): number => {
  const text = typed.toLowerCase();
  const isRepeated = [...text].every((letter) => letter === text[0]);
  const prefix = isRepeated ? text[0] : text;
  // Tant qu'on précise le même mot, l'élément courant reste candidat.
  const start = isRepeated ? from + 1 : Math.max(0, from);
  for (let step = 0; step < labels.length; step += 1) {
    const index = (start + step) % labels.length;
    if (labels[index].toLowerCase().startsWith(prefix)) return index;
  }
  return -1;
};

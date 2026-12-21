import type { PropertySheetProps } from './PropertySheet';

/** Enregistre puis ferme : le bouton OK et la touche Entrée. */
export const acceptSheet = ({ hasChanges, onApply, onClose }: Pick<PropertySheetProps, 'hasChanges' | 'onApply' | 'onClose'>): void => {
  if (!hasChanges || onApply() !== false) onClose();
};

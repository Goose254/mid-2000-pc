import React from 'react';
import { useTranslation } from 'react-i18next';

import { PixelIcon } from '@/components/atoms/PixelIcon/PixelIcon';
import { StripIcon } from '@/components/atoms/StripIcon/StripIcon';
import Icons from '@/assets/toolbars/wordpad.png';

/** Les outils, dans l'ordre de la bande. */
const TOOLS = [
  'new', 'open', 'save', 'print', 'preview', 'find', 'cut', 'copy', 'paste', 'undo', 'date',
  'bold', 'italic', 'underline', 'color', 'left', 'center', 'right', 'bullets',
] as const;

export type ToolName = (typeof TOOLS)[number];

/** Sur le CD français, « Gras » et « Souligné » ont leur initiale : en anglais, il faut un B et un U. */
const ENGLISH: Partial<Record<ToolName, string[]>> = {
  bold: ['.######...', '..##..##..', '..##..##..', '..##..##..', '..#####...', '..##..##..', '..##..##..', '..##..##..', '.######...'],
  underline: ['####.####', '.##...##.', '.##...##.', '.##...##.', '.##...##.', '.##...##.', '.##...##.', '..#####..', '.........', '#########'],
};

export const ToolIcon: React.FC<{ name: ToolName; disabled?: boolean }> = ({ name, disabled }) => {
  const { i18n } = useTranslation();
  const letter = i18n.language.startsWith('fr') ? undefined : ENGLISH[name];
  return letter ? <PixelIcon rows={letter} /> : <StripIcon strip={Icons} index={TOOLS.indexOf(name)} disabled={disabled} />;
};

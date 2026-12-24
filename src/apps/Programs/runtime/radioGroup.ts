import type { ControlKind } from './protocol';

/** Boutons d'option qui se suivent, autour de celui-ci : un seul est choisi. */
export const radioGroup = (controls: { id: number; kind: ControlKind }[], id: number): number[] => {
  const at = controls.findIndex((control) => control.id === id);
  let start = at;
  while (start > 0 && controls[start - 1].kind === 'radio') start -= 1;
  let end = at + 1;
  while (end < controls.length && controls[end].kind === 'radio') end += 1;
  return controls.slice(start, end).map((control) => control.id);
};

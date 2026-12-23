import { useCallback, useLayoutEffect, useRef } from 'react';

/** Boîtes de dialogue ouvertes, de la plus ancienne à la plus récente. */
const stack: symbol[] = [];

/**
 * Inscrit une boîte de dialogue dans la pile. La fonction renvoyée dit si elle
 * est au sommet : quand une question s'ouvre par-dessus « Enregistrer sous »,
 * Entrée et Échap ne concernent que la question. Un avis (`isNotice`) reste hors
 * de la pile : il s'affiche sans prendre le clavier aux autres boîtes.
 */
export const useDialogStack = (isNotice = false): (() => boolean) => {
  const id = useRef(Symbol('dialog'));

  useLayoutEffect(() => {
    if (isNotice) return;
    const key = id.current;
    stack.push(key);
    return () => {
      stack.splice(stack.indexOf(key), 1);
    };
  }, [isNotice]);

  return useCallback(() => isNotice || stack[stack.length - 1] === id.current, [isNotice]);
};

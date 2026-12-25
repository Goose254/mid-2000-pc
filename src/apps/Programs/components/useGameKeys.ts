import { useEffect } from 'react';
import { isSecurityKeys } from '@/common/utils/securityKeys';

import type { ProgramProcess } from '../runtime/ProgramProcess';

/** Clavier d'un jeu : tout ce qu'on enfonce et relâche, avant Windows et le navigateur. */
export const useGameKeys = (process: ProgramProcess, isOn: boolean): void => {
  useEffect(() => {
    if (!isOn) return;
    /** Touches enfoncées, par leur place sur le clavier. */
    const held = new Map<string, string>();
    const release = (code: string) => {
      process.send({ kind: 'release', data: `${code}\n${held.get(code) ?? ''}` });
      held.delete(code);
    };
    const releaseAll = () => [...held.keys()].forEach(release);

    const handleKeyDown = (event: KeyboardEvent) => {
      const { code, key, repeat } = event;
      // Un menu ouvert se sert des flèches ; la touche Windows et Ctrl+Alt+Suppr sont à Windows.
      if (!code || event.metaKey || code.startsWith('Meta') || isSecurityKeys(event) || document.querySelector('[data-popup]')) return;
      event.preventDefault();
      event.stopPropagation();
      held.set(code, key);
      process.send({ kind: 'press', b: repeat ? 1 : 0, data: `${code}\n${key}` });
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (!held.has(event.code)) return;
      event.preventDefault();
      event.stopPropagation();
      release(event.code);
    };
    // Avancer avec W en tirant avec Ctrl fermerait l'onglet : le navigateur demande d'abord.
    const handleUnload = (event: BeforeUnloadEvent) => {
      if (held.size > 0) event.preventDefault();
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('blur', releaseAll);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('blur', releaseAll);
      window.removeEventListener('beforeunload', handleUnload);
      releaseAll();
    };
  }, [process, isOn]);
};

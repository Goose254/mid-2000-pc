import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './accessories.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWorkArea } from '@/common/utils/workArea';
import { characterOf, Key, LAYOUTS, Modifiers, typeKey } from '../keyboard';

const RELEASED: Modifiers = { shift: false, caps: false, ctrl: false, alt: false, altGr: false };
const MODIFIERS: Record<string, keyof Modifiers> = { Shift: 'shift', CapsLock: 'caps', Control: 'ctrl', Alt: 'alt', AltGraph: 'altGr' };

/** Clavier visuel (`osk.exe`) : tape dans la fenêtre active sans prendre sa place. */
export const OnScreenKeyboardMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { i18n } = useTranslation();
  const [held, setHeld] = useState(RELEASED);

  // En bas de l'écran, et la fenêtre qui était active le redevient.
  useEffect(() => {
    const { windows, setWindowPosition, bringToFront } = useWindowsStore.getState();
    const { size } = windows.find(({ id }) => id === windowId)!;
    const area = getWorkArea();
    setWindowPosition(windowId, { x: Math.max(0, (area.width - size.width) / 2), y: Math.max(0, area.height - size.height - 8) });
    const previous = windows.filter(({ id, isMinimized }) => id !== windowId && !isMinimized).sort((a, b) => b.zIndex - a.zIndex)[0];
    if (previous) bringToFront(previous.id);
  }, [windowId]);

  const press = (key: Key) => {
    const modifier = MODIFIERS[key.key];
    if (modifier) {
      setHeld({ ...held, [modifier]: !held[modifier] });
      return;
    }
    const character = key.key.length === 1 ? characterOf(key, held) : key.key;
    if (character) typeKey(character, held);
    // Les touches de contrôle ne servent qu'une fois, sauf le verrouillage.
    setHeld({ ...RELEASED, caps: held.caps });
  };

  return (
    <div
      className={styles.keyboard}
      onMouseDown={(event) => {
        // Ni focus ni fenêtre active : la frappe va à la fenêtre d'en dessous.
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      {LAYOUTS[i18n.language.startsWith('en') ? 'en' : 'fr'].map((row, index) => (
        <div key={index} className={styles.keys}>
          {row.map((key, position) => (
            <button
              key={position}
              type="button"
              tabIndex={-1}
              style={{ flexGrow: key.width ?? 1 }}
              aria-label={key.key}
              aria-pressed={MODIFIERS[key.key] && held[MODIFIERS[key.key]]}
              onClick={() => press(key)}
            >
              {key.label ?? (key.key.length === 1 ? characterOf(key, held) : key.key)}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
};

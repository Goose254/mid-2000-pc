import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './accessories.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWorkArea } from '@/common/utils/workArea';
import { readStored, writeStored } from '@/common/utils/storage';
import { playSound } from '@/common/sound/playSound';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import KeyboardIcon from '@/assets/icons/on-screen-keyboard.svg';
import { characterOf, Key, KEY_GAP, KEY_WIDTH, LAYOUTS, Modifiers, NAVIGATION, NUMBER_PAD, typeKey } from '../keyboard';

const SETTINGS_KEY = 'mid-2000-pc-osk-v1';
const WIDTHS = { enhanced: 612, standard: 421 };

const RELEASED: Modifiers = { shift: false, caps: false, ctrl: false, alt: false, altGr: false };
const MODIFIERS: Record<string, keyof Modifiers> = { Shift: 'shift', CapsLock: 'caps', Control: 'ctrl', Alt: 'alt', AltGraph: 'altGr' };

/** Touches qui changent les autres : bleu pâle. */
const PALE = new Set([...Object.keys(MODIFIERS), 'Meta', 'ContextMenu', 'ScrollLock', 'NumLock', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/** Dessins des touches sans texte : drapeau, menu, flèches. */
const DRAWINGS: Record<string, React.ReactNode> = {
  Meta: (
    <>
      <path fill="#f00" d="M5 1l5 1-1 6-6-1z" />
      <path fill="#0f0" d="M11 3l6 1-1 6-6-1z" />
      <path fill="#00f" d="M3 8l6 1-1 6-6-1z" />
      <path fill="#ff0" d="M10 10l5 1-1 6-5-1z" />
    </>
  ),
  ContextMenu: <path fill="none" stroke="#000" d="M3.500 .5h12v16h-12zM3 4.500h13M6 7.500h7M6 10.500h7M6 13.500h7" />,
  ArrowUp: <path d="M8 16V6H4l5-5 5 5h-4v10z" />,
  ArrowDown: <path d="M8 1v10H4l5 5 5-5h-4V1z" />,
  ArrowLeft: <path d="M16 8H7V4L2 9l5 5v-4h9z" />,
  ArrowRight: <path d="M2 8h9V4l5 5-5 5v-4H2z" />,
};

interface Settings {
  isEnhanced: boolean;
  isOnTop: boolean;
  hasClick: boolean;
}

/** Clavier visuel (`osk.exe`) : tape dans la fenêtre active sans prendre sa place. */
export const OnScreenKeyboardMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('Accessories', { keyPrefix: 'osk' });
  const { t: tCommon } = useTranslation();
  const [held, setHeld] = useState(RELEASED);
  const [showsAbout, setShowsAbout] = useState(false);
  const [settings, setSettings] = useState<Settings>(() => ({
    isEnhanced: true,
    isOnTop: true,
    hasClick: false,
    ...(readStored(SETTINGS_KEY) as Partial<Settings> | null),
  }));
  const { isEnhanced, isOnTop, hasClick } = settings;
  const change = (changes: Partial<Settings>) => {
    const next = { ...settings, ...changes };
    setSettings(next);
    writeStored(SETTINGS_KEY, next);
  };

  // En bas de l'écran, et la fenêtre qui était active le redevient.
  useEffect(() => {
    const { windows, setWindowPosition, bringToFront } = useWindowsStore.getState();
    const { size } = windows.find(({ id }) => id === windowId)!;
    const area = getWorkArea();
    setWindowPosition(windowId, { x: Math.max(0, Math.round((area.width - size.width) / 2)), y: Math.max(0, area.height - size.height - 8) });
    const previous = windows.filter(({ id, isMinimized }) => id !== windowId && !isMinimized).sort((a, b) => b.zIndex - a.zIndex)[0];
    if (previous) bringToFront(previous.id);
  }, [windowId]);
  useEffect(() => {
    const { windows, updateWindow } = useWindowsStore.getState();
    const { size } = windows.find(({ id }) => id === windowId)!;
    const width = Math.min(WIDTHS[isEnhanced ? 'enhanced' : 'standard'], getWorkArea().width);
    updateWindow(windowId, { alwaysOnTop: isOnTop, size: { ...size, width } });
  }, [windowId, isEnhanced, isOnTop]);

  const press = (key: Key) => {
    if (hasClick) playSound('navigate');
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

  const renderBlock = (rows: Key[][]) => (
    <div>
      {rows.map((row, index) => (
        <div key={index} className={styles.keys}>
          {row.map((key, position) => (
            <button
              key={position}
              type="button"
              tabIndex={-1}
              className={PALE.has(key.key) ? styles.pale : undefined}
              data-tall={key.isTall}
              style={{ width: key.width ?? KEY_WIDTH, marginLeft: (key.gap ?? 0) + (position ? KEY_GAP : 0) }}
              aria-label={key.key}
              aria-pressed={MODIFIERS[key.key] && held[MODIFIERS[key.key]]}
              onClick={() => press(key)}
            >
              {DRAWINGS[key.key] ? (
                <svg viewBox="0 0 18 18">{DRAWINGS[key.key]}</svg>
              ) : (
                <span className="pixel-center">{key.label ?? (key.key.length === 1 ? characterOf(key, held) : key.key)}</span>
              )}
            </button>
          ))}
        </div>
      ))}
    </div>
  );

  return (
    <div className={styles.keyboardWindow}>
      <MenuBar
        menus={[
          { label: t('file'), items: [{ label: t('exit'), onClick: () => useWindowsStore.getState().closeWindow(windowId) }] },
          {
            label: t('keyboard'),
            items: [
              { label: t('enhanced'), mark: isEnhanced && 'bullet', onClick: () => change({ isEnhanced: true }) },
              { label: t('standard'), mark: !isEnhanced && 'bullet', onClick: () => change({ isEnhanced: false }) },
            ],
          },
          {
            label: t('settings'),
            items: [
              { label: t('onTop'), mark: isOnTop && 'check', onClick: () => change({ isOnTop: !isOnTop }) },
              { label: t('click'), mark: hasClick && 'check', onClick: () => change({ hasClick: !hasClick }) },
            ],
          },
          { label: tCommon('helpMenu'), items: [{ label: t('about'), onClick: () => setShowsAbout(true) }] },
        ]}
      />
      <div
        className={styles.keyboard}
        onMouseDown={(event) => {
          // Ni focus ni fenêtre active : la frappe va à la fenêtre d'en dessous.
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {renderBlock(LAYOUTS[i18n.language.startsWith('en') ? 'en' : 'fr'])}
        {isEnhanced && renderBlock(NAVIGATION)}
        {isEnhanced && renderBlock(NUMBER_PAD)}
      </div>
      {showsAbout && <AboutDialog windowId={windowId} title={t('about')} program={tCommon('apps.onScreenKeyboard')} icon={KeyboardIcon} onClose={() => setShowsAbout(false)} />}
    </div>
  );
};

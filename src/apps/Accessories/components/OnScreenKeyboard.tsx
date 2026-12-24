import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './accessories.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { DEFAULT_FONT, NotepadFont } from '@/apps/Notepad/font';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWorkArea } from '@/common/utils/workArea';
import { readStored, writeStored } from '@/common/utils/storage';
import { playFile, soundFile } from '@/common/sound/playSound';
import { tried } from '@/common/tips/triedStore';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { FontDialog } from '@/components/organisms/FontDialog/FontDialog';
import { KeyboardAbout, KeyboardNotice, TypingDialog, TypingSettings } from './KeyboardDialogs';
import { characterOf, inBlock, Key, KEY_GAP, KEY_WIDTH, KeyCount, mainBlock, Modifiers, NAVIGATION, NUMBER_PAD, typeKey } from '../keyboard';

const SETTINGS_KEY = 'mid-2000-pc-osk-v1';
const WIDTHS = { enhanced: 612, standard: 421 };
const KEY_COUNTS = [
  { count: 101, label: 'keys101' },
  { count: 102, label: 'keys102' },
  { count: 106, label: 'keysJapanese' },
] as const;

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

interface Settings extends TypingSettings {
  isEnhanced: boolean;
  isBlock: boolean;
  /** Selon la langue, tant qu'on n'a pas choisi. */
  keyCount: KeyCount | null;
  font: NotepadFont | null;
  hidesNotice: boolean;
  isOnTop: boolean;
  hasClick: boolean;
}

/** Clavier visuel (`osk.exe`) : tape dans la fenêtre active sans prendre sa place. */
export const OnScreenKeyboardMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('Accessories', { keyPrefix: 'osk' });
  const { t: tCommon } = useTranslation();
  const [held, setHeld] = useState(RELEASED);
  const [dialog, setDialog] = useState<'typing' | 'font' | 'about' | null>(null);
  const closeDialog = () => setDialog(null);
  const [settings, setSettings] = useState<Settings>(() => ({
    isEnhanced: true,
    isOnTop: true,
    hasClick: false,
    isBlock: false,
    keyCount: null,
    font: null,
    hidesNotice: false,
    typing: 'click',
    hoverDelay: 1,
    scanDelay: 1,
    scanKey: ' ',
    ...(readStored(SETTINGS_KEY) as Partial<Settings> | null),
  }));
  const { isEnhanced, isOnTop, hasClick, isBlock, font, typing } = settings;
  const [showsNotice, setShowsNotice] = useState(!settings.hidesNotice);
  const language = i18n.language.startsWith('en') ? 'en' : 'fr';
  const keyCount = settings.keyCount ?? (language === 'en' ? 101 : 102);
  const main = mainBlock(language, keyCount);
  const blocks = [isBlock ? inBlock(main) : main, ...(isEnhanced ? [NAVIGATION, NUMBER_PAD] : [])];
  const change = (changes: Partial<Settings>) => {
    const next = { ...settings, ...changes };
    setSettings(next);
    writeStored(SETTINGS_KEY, next);
  };

  // En bas de l'écran.
  useEffect(() => {
    const { windows, setWindowPosition } = useWindowsStore.getState();
    const { size } = windows.find(({ id }) => id === windowId)!;
    const area = getWorkArea();
    setWindowPosition(windowId, { x: Math.max(0, Math.round((area.width - size.width) / 2)), y: Math.max(0, area.height - size.height - 8) });
  }, [windowId]);
  // L'avertissement lu, la fenêtre qui était active le redevient.
  useEffect(() => {
    if (showsNotice) return;
    const { windows, bringToFront } = useWindowsStore.getState();
    const previous = windows.filter(({ id, isMinimized }) => id !== windowId && !isMinimized).sort((a, b) => b.zIndex - a.zIndex)[0];
    if (previous) bringToFront(previous.id);
  }, [windowId, showsNotice]);
  useEffect(() => {
    const { windows, updateWindow } = useWindowsStore.getState();
    const { size } = windows.find(({ id }) => id === windowId)!;
    const width = Math.min(WIDTHS[isEnhanced ? 'enhanced' : 'standard'], getWorkArea().width);
    updateWindow(windowId, { alwaysOnTop: isOnTop, size: { ...size, width } });
  }, [windowId, isEnhanced, isOnTop]);

  const press = (key: Key) => {
    const click = hasClick && soundFile('osk-click');
    if (click) playFile(click);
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

  const pressRef = useRef(press);
  pressRef.current = press;

  // « Pointer pour sélectionner » : la touche s'enfonce après une attente.
  const hoverTimer = useRef(0);
  const stopHover = () => window.clearTimeout(hoverTimer.current);
  const startHover = (key: Key) => {
    if (typing !== 'hover') return;
    stopHover();
    hoverTimer.current = window.setTimeout(() => {
      pressRef.current(key);
      tried('clavier-visuel-survol');
    }, settings.hoverDelay * 1000);
  };
  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);

  // Balayage : les rangées s'allument l'une après l'autre, puis les touches de celle que l'on arrête.
  const scanRows = blocks.flatMap((rows, block) => rows.map((keys, row) => ({ block, row, keys }))).filter(({ keys }) => keys.length > 0);
  const [scan, setScan] = useState({ row: 0, key: -1 });
  const scanRef = useRef({ rows: scanRows, scan });
  scanRef.current = { rows: scanRows, scan };
  const isScanning = typing === 'scan' && dialog === null && !showsNotice;
  useEffect(() => {
    if (!isScanning) return;
    const timer = window.setInterval(() => {
      const { rows } = scanRef.current;
      setScan(({ row, key }) => {
        if (key < 0) return { row: (row + 1) % rows.length, key };
        // Une rangée parcourue sans choix : on revient aux rangées.
        return key + 1 < rows[row].keys.length ? { row, key: key + 1 } : { row, key: -1 };
      });
    }, settings.scanDelay * 1000);
    const choose = (event: KeyboardEvent) => {
      // Les frappes du clavier visuel lui-même ne comptent pas.
      if (!event.isTrusted || event.key !== settings.scanKey) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      const { rows, scan: at } = scanRef.current;
      if (at.key < 0) {
        setScan({ row: at.row, key: 0 });
        return;
      }
      pressRef.current(rows[at.row].keys[at.key]);
      setScan({ row: 0, key: -1 });
    };
    window.addEventListener('keydown', choose, true);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', choose, true);
    };
  }, [isScanning, settings.scanDelay, settings.scanKey]);
  const lit = isScanning ? scanRows[scan.row] : undefined;
  const isLit = (block: number, row: number, key: number) => lit?.block === block && lit.row === row && (scan.key < 0 || scan.key === key);

  const renderBlock = (rows: Key[][], block: number) => (
    <div key={block}>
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
              data-lit={isLit(block, index, position) || undefined}
              onPointerEnter={() => startHover(key)}
              onPointerLeave={stopHover}
              onClick={() => typing !== 'hover' && press(key)}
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
              null,
              { label: t('boardRegular'), mark: !isBlock && 'bullet', onClick: () => change({ isBlock: false }) },
              { label: t('boardBlock'), mark: isBlock && 'bullet', onClick: () => change({ isBlock: true }) },
              null,
              ...KEY_COUNTS.map(({ count, label }) => ({ label: t(label), mark: keyCount === count && ('bullet' as const), onClick: () => change({ keyCount: count }) })),
            ],
          },
          {
            label: t('settings'),
            items: [
              { label: t('onTop'), mark: isOnTop && 'check', onClick: () => change({ isOnTop: !isOnTop }) },
              null,
              { label: t('click'), mark: hasClick && 'check', onClick: () => change({ hasClick: !hasClick }) },
              null,
              { label: t('typing'), onClick: () => setDialog('typing') },
              null,
              { label: t('font'), onClick: () => setDialog('font') },
            ],
          },
          { label: tCommon('helpMenu'), items: [{ label: t('contents'), onClick: () => openHelp('accessibility') }, null, { label: t('about'), onClick: () => setDialog('about') }] },
        ]}
      />
      <div
        className={styles.keyboard}
        style={font ? ({ '--key-font': `${font.italic ? 'italic ' : ''}${font.bold ? 'bold ' : ''}${Math.min(15, Math.round((font.size * 96) / 72))}px/1.2 '${font.family}', sans-serif` } as React.CSSProperties) : undefined}
        onMouseDown={(event) => {
          // Ni focus ni fenêtre active : la frappe va à la fenêtre d'en dessous.
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {blocks.map(renderBlock)}
      </div>
      {dialog === 'typing' && <TypingDialog windowId={windowId} settings={settings} onSubmit={({ hoverDelay, scanDelay, scanKey, ...mode }) => change({ hoverDelay, scanDelay, scanKey, typing: mode.typing })} onClose={closeDialog} />}
      {dialog === 'font' && (
        <FontDialog
          windowId={windowId}
          font={font ?? { ...DEFAULT_FONT, family: 'Arial', size: 9 }}
          onSubmit={(next) => {
            change({ font: next });
            closeDialog();
          }}
          onClose={closeDialog}
        />
      )}
      {dialog === 'about' && <KeyboardAbout windowId={windowId} onClose={closeDialog} />}
      {showsNotice && (
        <KeyboardNotice
          windowId={windowId}
          onClose={(hidesNotice) => {
            setShowsNotice(false);
            if (hidesNotice) change({ hidesNotice });
          }}
        />
      )}
    </div>
  );
};

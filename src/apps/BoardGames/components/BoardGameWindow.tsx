import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './board.module.scss';

import { useWindowsStore } from '@/common/stores/windowsStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuBar, MenuEntry } from '@/components/molecules/MenuBar/MenuBar';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { LEVELS } from '../board';

interface BoardGameWindowProps {
  windowId: string;
  name: string;
  icon: string;
  theme: 'reversi' | 'checkers';
  level: number;
  onLevel: (level: number) => void;
  onNew: () => void;
  onUndo?: () => void;
  options?: MenuEntry[];
  status: string;
  score: string;
  /** Contenu, nom et classes de chaque case. */
  squares: { label: string; className?: string; content?: React.ReactNode }[];
  onSquare: (square: number) => void;
}

const ARROWS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 };

/** Fenêtre commune aux jeux de plateau : menus, plateau de 64 cases et barre d'état. */
export const BoardGameWindow: React.FC<BoardGameWindowProps> = ({ windowId, name, icon, theme, level, onLevel, onNew, onUndo, options = [], status, score, squares, onSquare }) => {
  const { t } = useTranslation('BoardGames');
  const { t: tCommon } = useTranslation();
  const [showsAbout, setShowsAbout] = useState(false);
  const [focused, setFocused] = useState(theme === 'reversi' ? 19 : 40);
  useWindowKeys(windowId, { F2: onNew, 'Ctrl+Z': () => onUndo?.() }, !showsAbout);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = ARROWS[event.key];
    if (!step) return;
    event.preventDefault();
    const next = focused + step;
    if (next < 0 || next > 63 || (Math.abs(step) === 1 && Math.floor(next / 8) !== Math.floor(focused / 8))) return;
    setFocused(next);
    (event.currentTarget.children[next] as HTMLElement).focus();
  };

  return (
    <div className={styles.window}>
      <MenuBar
        menus={[
          {
            label: t('menu.game'),
            items: [
              { label: t('menu.new'), info: 'F2', onClick: onNew },
              { label: t('menu.undo'), info: 'Ctrl+Z', disabled: !onUndo, onClick: onUndo },
              null,
              { label: t('menu.exit'), onClick: () => useWindowsStore.getState().requestCloseWindow(windowId) },
            ],
          },
          {
            label: t('menu.options'),
            items: [
              ...LEVELS.map((depth, index): MenuEntry => ({ label: t(`level.${index}`), mark: level === depth && 'bullet', onClick: () => onLevel(depth) })),
              ...(options.length > 0 ? [null, ...options] : []),
            ],
          },
          { label: tCommon('helpMenu'), items: [{ label: t('menu.about', { name }), onClick: () => setShowsAbout(true) }] },
        ]}
      />
      <div className={`${styles.table} ${styles[theme]}`}>
        <div className={styles.board} role="group" aria-label={name} onKeyDown={handleKeyDown}>
          {squares.map(({ label, className = '', content }, square) => (
            <button
              key={square}
              type="button"
              data-square={square}
              aria-label={label}
              tabIndex={square === focused ? 0 : -1}
              className={`${styles.square} ${className}`}
              onFocus={() => setFocused(square)}
              onClick={() => onSquare(square)}
            >
              {content}
            </button>
          ))}
        </div>
      </div>
      <WindowStatusBar>
        <StatusBarItem role="status">{status}</StatusBarItem>
        <StatusBarItem>{score}</StatusBarItem>
      </WindowStatusBar>
      {showsAbout && <AboutDialog windowId={windowId} title={t('menu.about', { name })} program={name} icon={icon} onClose={() => setShowsAbout(false)} />}
    </div>
  );
};

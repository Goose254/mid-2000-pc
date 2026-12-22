import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './solitaire.module.scss';

import SolitaireIcon from '@/assets/icons/solitaire.svg';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarMenuButton } from '@/components/atoms/WindowToolbarMenuButton/WindowToolbarMenuButton';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { backUrl, CARD_HEIGHT, CARD_WIDTH, faceUrl } from '../cardArt';
import { canRecycle, Card, deal, draw, Game, isWon, move, Pile, sendAllHome, sendHome, tick, timeBonus, turnUp } from '../game';
import { layoutTable, pileAt, PlacedCard } from '../layout';
import { loadSettings, saveSettings, SolitaireSettings } from '../settings';
import { Cascade } from './Cascade';
import { DeckDialog, OptionsDialog } from './SolitaireDialogs';

/** En deçà, un appui reste un clic. */
const DRAG_THRESHOLD = 3;

interface Drag {
  from: Pile;
  cards: Card[];
  origin: PlacedCard;
  startX: number;
  startY: number;
  x: number;
  y: number;
  isMoving: boolean;
}

type OpenDialog = 'options' | 'deck' | 'about' | 'dealAgain';

export const SolitaireMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('Solitaire');
  const { t: tCommon } = useTranslation();
  const [settings, setSettings] = useState(loadSettings);
  const [game, setGame] = useState(() => deal(settings));
  /** Le jeu d'origine n'annule que le dernier coup. */
  const [previous, setPrevious] = useState<Game | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [isCascading, setIsCascading] = useState(false);
  const [bonus, setBonus] = useState(0);
  const [size, setSize] = useState({ width: 573, height: 330 });
  const tableRef = useRef<HTMLDivElement>(null);

  const letters = t('letters');
  const isActive = useWindowsStore((state) => state.windows.some((window) => window.id === windowId && window.isActive));
  const isMinimized = useWindowsStore((state) => state.windows.some((window) => window.id === windowId && window.isMinimized));
  const hasWon = isWon(game);
  const table = useMemo(() => layoutTable(game, size.width, size.height), [game, size]);

  useEffect(() => {
    const element = tableRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth > 0) setSize({ width: element.clientWidth, height: element.clientHeight });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!game.isStarted || hasWon || isMinimized || !settings.isTimed) return;
    const timer = window.setInterval(() => setGame(tick), 1000);
    return () => window.clearInterval(timer);
  }, [game.isStarted, hasWon, isMinimized, settings.isTimed]);

  const play = (next: Game | null) => {
    if (!next || hasWon) return;
    setPrevious(game);
    setGame(next);
    if (!isWon(next)) return;
    const reward = timeBonus(next);
    setBonus(reward);
    setGame({ ...next, score: next.score + reward });
    setIsCascading(true);
  };

  const startGame = (rules: SolitaireSettings = settings) => {
    const carried = rules.scoring === 'vegas' && rules.keepScore && game.rules.scoring === 'vegas' ? game.score : 0;
    setGame(deal(rules, undefined, carried));
    setPrevious(null);
    setIsCascading(false);
    setBonus(0);
    setDialog(null);
  };

  const undo = () => {
    if (!previous || hasWon) return;
    // Annuler ne rend pas le temps passé.
    setGame({ ...previous, seconds: game.seconds, isStarted: true });
    setPrevious(null);
  };

  const changeSettings = (next: SolitaireSettings) => {
    setSettings(next);
    saveSettings(next);
    const isNewGame = next.drawCount !== settings.drawCount || next.scoring !== settings.scoring || next.isTimed !== settings.isTimed;
    if (isNewGame) startGame(next);
  };

  // --- Souris -----------------------------------------------------------------

  const pointIn = (event: { clientX: number; clientY: number }) => {
    const bounds = tableRef.current?.getBoundingClientRect();
    return { x: (event.clientX - (bounds?.left ?? 0)) / table.scale, y: (event.clientY - (bounds?.top ?? 0)) / table.scale };
  };

  const pressCard = (event: React.PointerEvent, placed: PlacedCard) => {
    if (event.button !== 0 || hasWon) return;
    const { pile, count } = placed;
    if (pile.kind === 'stock') {
      play(draw(game));
      return;
    }
    if (count === 0) {
      if (pile.kind === 'tableau') play(turnUp(game, pile.index));
      return;
    }
    const cards = table.cards.filter((other) => isSamePile(other.pile, pile)).slice(-count).map(({ card }) => card);
    const { x, y } = pointIn(event);
    setDrag({ from: pile, cards, origin: placed, startX: x, startY: y, x, y, isMoving: false });
  };

  const dragRef = useRef({ drag, finish: undefined as ((done: Drag) => void) | undefined, pointIn });
  dragRef.current = {
    drag,
    pointIn,
    finish: (done) => {
      setDrag(null);
      if (!done.isMoving) return;
      const target = pileAt(table, done.origin.x + done.x - done.startX, done.origin.y + done.y - done.startY, done.cards);
      if (target) play(move(game, done.from, done.cards.length, target));
    },
  };

  const isDragging = drag !== null;
  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (event: PointerEvent) => {
      const { x, y } = dragRef.current.pointIn(event);
      setDrag((current) =>
        current && {
          ...current,
          x,
          y,
          isMoving: current.isMoving || Math.hypot(x - current.startX, y - current.startY) > DRAG_THRESHOLD,
        }
      );
    };
    const handleUp = () => {
      const { drag, finish } = dragRef.current;
      if (drag) finish?.(drag);
    };
    const handleCancel = () => setDrag(null);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
    };
  }, [isDragging]);

  // --- Clavier ----------------------------------------------------------------

  const keyRef = useRef({ startGame, undo });
  keyRef.current = { startGame, undo };
  useEffect(() => {
    if (!isActive || dialog) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const isUndo = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z';
      if (event.key === 'F2') keyRef.current.startGame();
      else if (isUndo) keyRef.current.undo();
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, dialog]);

  const endCascade = () => {
    setIsCascading(false);
    setDialog('dealAgain');
  };

  const cardName = ({ card, isUp }: PlacedCard): string => {
    if (!isUp) return t('card.faceDown');
    return t('card.name', { rank: t(`card.rank.${(card % 13) + 1}`), suit: t(`card.suit.${Math.floor(card / 13)}`) });
  };

  const offset = drag?.isMoving ? { x: drag.x - drag.startX, y: drag.y - drag.startY } : null;
  const score = game.score;
  const formattedScore =
    settings.scoring === 'vegas'
      ? new Intl.NumberFormat(i18n.language, { style: 'currency', currency: t('currency'), maximumFractionDigits: 0 }).format(score)
      : String(score);

  return (
    <div className={styles.solitaire}>
      <WindowToolbar variant="plain" lastToolbar>
        <WindowToolbarMenuButton label={t('menu.game')}>
          <FloatingMenu>
            <MenuItem label={t('menu.deal')} info="F2" onClick={() => startGame()} />
            <MenuSeparator />
            <MenuItem label={t('menu.undo')} info="Ctrl+Z" disabled={!previous || hasWon} onClick={undo} />
            <MenuItem label={t('menu.deck')} onClick={() => setDialog('deck')} />
            <MenuItem label={t('menu.options')} onClick={() => setDialog('options')} />
            <MenuSeparator />
            <MenuItem label={t('menu.exit')} onClick={() => useWindowsStore.getState().requestCloseWindow(windowId)} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={tCommon('helpMenu')}>
          <FloatingMenu>
            <MenuItem label={t('menu.about')} onClick={() => setDialog('about')} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
      </WindowToolbar>

      <div
        ref={tableRef}
        className={styles.table}
        onContextMenu={(event) => {
          event.preventDefault();
          play(sendAllHome(game));
        }}
      >
        <div className={styles.scaled} style={{ transform: `scale(${table.scale})` }}>
          {table.slots.map(({ pile, x, y }) =>
            pile.kind === 'stock' ? (
              <button
                key="stock"
                type="button"
                className={styles.slot}
                aria-label={t('stock')}
                style={{ left: x, top: y }}
                onClick={() => play(draw(game))}
              >
                {game.stock.length === 0 && (
                  <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
                    {canRecycle(game) ? (
                      <circle cx="20" cy="20" r="16" fill="none" stroke="#00ff00" strokeWidth="5" />
                    ) : (
                      <path d="M6 6l28 28M34 6L6 34" stroke="#ff0000" strokeWidth="5" />
                    )}
                  </svg>
                )}
              </button>
            ) : (
              <div
                key={`${pile.kind}${'index' in pile ? pile.index : ''}`}
                className={`${styles.slot} ${pile.kind === 'tableau' ? styles.empty : ''}`}
                style={{ left: x, top: y }}
              />
            )
          )}

          {table.cards.map((placed, order) => {
            const { card, x, y, isUp, pile, count } = placed;
            const isDragged = offset !== null && drag!.cards.includes(card) && !settings.outlineDragging;
            return (
              <img
                key={card}
                src={isUp ? faceUrl(card, letters) : backUrl(settings.back)}
                alt={cardName(placed)}
                data-pile={'index' in pile ? `${pile.kind}-${pile.index}` : pile.kind}
                className={`${styles.card} ${count > 0 ? styles.playable : ''}`}
                draggable={false}
                style={{ left: x + (isDragged ? offset.x : 0), top: y + (isDragged ? offset.y : 0), zIndex: isDragged ? 100 + order : order }}
                onPointerDown={(event) => pressCard(event, placed)}
                onDoubleClick={() => {
                  if (count === 1 && pile.kind !== 'stock') play(sendHome(game, pile));
                }}
              />
            );
          })}

          {offset && settings.outlineDragging && (
            <div
              className={styles.outline}
              style={{
                left: drag!.origin.x + offset.x,
                top: drag!.origin.y + offset.y,
                width: CARD_WIDTH,
                height: CARD_HEIGHT + (drag!.cards.length - 1) * 15,
              }}
            />
          )}
        </div>
        {isCascading && <Cascade table={table} width={size.width} height={size.height} letters={letters} onEnd={endCascade} />}
      </div>

      {settings.showStatusBar && (
        <div className={styles.statusBar} role="status">
          {bonus > 0 && <span className={styles.bonus}>{t('bonus', { points: bonus })}</span>}
          {settings.scoring !== 'none' && (
            <span className={settings.scoring === 'vegas' && score < 0 ? styles.debt : undefined}>{t('score', { score: formattedScore })}</span>
          )}
          {settings.isTimed && <span>{t('time', { seconds: game.seconds })}</span>}
        </div>
      )}

      {dialog === 'options' && <OptionsDialog windowId={windowId} settings={settings} onSubmit={changeSettings} onClose={() => setDialog(null)} />}
      {dialog === 'deck' && <DeckDialog windowId={windowId} settings={settings} onSubmit={changeSettings} onClose={() => setDialog(null)} />}
      {dialog === 'about' && (
        <AboutDialog
          windowId={windowId}
          title={t('menu.about')}
          program={tCommon('apps.solitaire')}
          icon={SolitaireIcon}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'dealAgain' && (
        <MessageBox
          windowId={windowId}
          title={tCommon('apps.solitaire')}
          icon="question"
          message={t('dealAgain')}
          confirmLabel={tCommon('dialog.yes')}
          onConfirm={() => startGame()}
          cancelLabel={tCommon('dialog.no')}
          onCancel={() => setDialog(null)}
        />
      )}
    </div>
  );
};

const isSamePile = (a: PlacedCard['pile'], b: PlacedCard['pile']): boolean =>
  a.kind === b.kind && ('index' in a ? a.index : -1) === ('index' in b ? b.index : -1);

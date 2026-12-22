import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './CardTable.module.scss';

import { backUrl, CARD_HEIGHT, CARD_WIDTH, faceUrl } from '@/apps/Solitaire/cardArt';
import { Card } from '@/apps/Solitaire/game';

/** En deçà, un appui reste un clic. */
const DRAG_THRESHOLD = 4;

export interface TableCard {
  /** Identité de la carte : la même d'un rendu à l'autre. */
  id: number;
  face: Card;
  isUp: boolean;
  x: number;
  y: number;
  /** Tas où elle se trouve. */
  pile: string;
  /** Cartes emportées en la prenant (elle et celles du dessus) ; 0 si elle ne bouge pas. */
  grab: number;
  isSelected?: boolean;
}

export interface TablePile {
  id: string;
  x: number;
  y: number;
  height?: number;
  /** Trace l'emplacement, visible quand il est vide. */
  hasOutline?: boolean;
  label?: string;
}

interface CardTableProps {
  cards: TableCard[];
  piles: TablePile[];
  /** Largeur du tapis, réduite pour tenir dans une fenêtre plus étroite. */
  width: number;
  back?: number;
  /** Les cartes glissent jusqu'à leur nouvelle place. */
  isAnimated?: boolean;
  onResize?: (size: { width: number; height: number }) => void;
  onMove: (from: string, count: number, to: string) => void;
  onPileClick?: (pile: string, count: number) => void;
  onPileDoubleClick?: (pile: string) => void;
  children?: React.ReactNode;
}

interface Drag {
  pile: string;
  ids: number[];
  x: number;
  y: number;
  startX: number;
  startY: number;
  isMoving: boolean;
}

/** Tapis de cartes : il place les cartes et les fait glisser d'un tas à l'autre. */
export const CardTable: React.FC<CardTableProps> = ({ cards, piles, width, back = 0, isAnimated = false, onResize, onMove, onPileClick, onPileDoubleClick, children }) => {
  const { t } = useTranslation('Solitaire');
  const rootRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [drag, setDrag] = useState<Drag | null>(null);
  const resizeRef = useRef(onResize);
  resizeRef.current = onResize;

  useEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth === 0) return;
      const next = Math.min(1, element.clientWidth / width);
      setScale(next);
      resizeRef.current?.({ width: element.clientWidth / next, height: element.clientHeight / next });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [width]);

  const pointIn = (event: { clientX: number; clientY: number }) => {
    const bounds = rootRef.current?.getBoundingClientRect();
    return { x: (event.clientX - (bounds?.left ?? 0)) / scale, y: (event.clientY - (bounds?.top ?? 0)) / scale };
  };

  /** Tas que la carte tenue recouvre le plus. */
  const pileUnder = (left: number, top: number): string | null => {
    let best: string | null = null;
    let bestArea = 0;
    for (const { id, x, y, height = CARD_HEIGHT } of piles) {
      const overlapX = Math.min(left, x) + CARD_WIDTH - Math.max(left, x);
      const overlapY = Math.min(top + CARD_HEIGHT, y + height) - Math.max(top, y);
      if (overlapX > 0 && overlapY > 0 && overlapX * overlapY > bestArea) [best, bestArea] = [id, overlapX * overlapY];
    }
    return best;
  };

  const press = (event: React.PointerEvent, card: TableCard) => {
    if (event.button !== 0) return;
    const { x, y } = pointIn(event);
    const inPile = cards.filter(({ pile }) => pile === card.pile);
    setDrag({ pile: card.pile, ids: card.grab ? inPile.slice(-card.grab).map(({ id }) => id) : [], x, y, startX: x, startY: y, isMoving: false });
  };

  const finish = (done: Drag) => {
    setDrag(null);
    if (!done.isMoving) {
      onPileClick?.(done.pile, done.ids.length);
      return;
    }
    const held = cards.find(({ id }) => id === done.ids[0]);
    const target = held && pileUnder(held.x + done.x - done.startX, held.y + done.y - done.startY);
    if (target && target !== done.pile) onMove(done.pile, done.ids.length, target);
  };

  const latest = useRef({ drag, finish, pointIn });
  latest.current = { drag, finish, pointIn };
  const isDragging = drag !== null;
  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (event: PointerEvent) => {
      const { x, y } = latest.current.pointIn(event);
      setDrag((current) => {
        if (!current) return current;
        const isFar = Math.hypot(x - current.startX, y - current.startY) > DRAG_THRESHOLD;
        return { ...current, x, y, isMoving: current.ids.length > 0 && (current.isMoving || isFar) };
      });
    };
    const handleUp = () => latest.current.drag && latest.current.finish(latest.current.drag);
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

  const nameOf = ({ face, isUp }: TableCard) =>
    isUp ? t('card.name', { rank: t(`card.rank.${(face % 13) + 1}`), suit: t(`card.suit.${Math.floor(face / 13)}`) }) : t('card.faceDown');

  return (
    <div ref={rootRef} className={styles.table} onContextMenu={(event) => event.preventDefault()}>
      <div className={styles.scaled} style={{ width, transform: `scale(${scale})` }}>
        {piles.map(({ id, x, y, hasOutline, label }) => (
          <div
            key={id}
            data-slot={id}
            title={label}
            className={hasOutline ? styles.slot : styles.card}
            style={{ left: x, top: y }}
            onClick={() => onPileClick?.(id, 0)}
          />
        ))}
        {cards.map((card, order) => {
          const isHeld = drag?.isMoving && drag.ids.includes(card.id);
          return (
            <img
              key={card.id}
              src={card.isUp ? faceUrl(card.face) : backUrl(back)}
              alt={nameOf(card)}
              data-pile={card.pile}
              draggable={false}
              className={`${styles.card} ${card.isSelected ? styles.selected : ''} ${isAnimated && !isHeld ? styles.gliding : ''}`}
              style={{
                left: card.x + (isHeld ? drag.x - drag.startX : 0),
                top: card.y + (isHeld ? drag.y - drag.startY : 0),
                zIndex: isHeld ? 1000 + order : order,
              }}
              onPointerDown={(event) => press(event, card)}
              onDoubleClick={() => onPileDoubleClick?.(card.pile)}
            />
          );
        })}
        {children}
      </div>
    </div>
  );
};

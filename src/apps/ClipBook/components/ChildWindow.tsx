import React, { useRef } from 'react';
import styles from './clipbook.module.scss';

import { TitleBar } from '@/components/molecules/TitleBar/TitleBar';
import { EDGES, MINIMIZED, resize, type Area, type Edge, type Rect } from '../mdi';

export interface Child {
  id: 'album' | 'clipboard';
  rect: Rect;
  isMinimized: boolean;
}

interface ChildWindowProps {
  child: Child;
  title: string;
  icon: string;
  isActive: boolean;
  isMaximized: boolean;
  zIndex: number;
  area: () => Area;
  onActivate: () => void;
  onMove: (rect: Rect) => void;
  onMinimize: () => void;
  onMaximize: () => void;
  onRestore: () => void;
  children: React.ReactNode;
}

/** Fenêtre interne : elle se déplace et s'étire dans l'Album, mais ne se ferme pas. */
export const ChildWindow: React.FC<ChildWindowProps> = (props) => {
  const { child, title, icon, isActive, isMaximized, zIndex, area, onActivate, onMove, onMinimize, onMaximize, onRestore, children } = props;
  const { rect, isMinimized } = child;
  const start = useRef({ x: 0, y: 0, rect });

  const drag = (update: (from: Rect, dx: number, dy: number) => Rect) => ({
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
      start.current = { x: event.clientX, y: event.clientY, rect };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      const { x, y, rect: from } = start.current;
      onMove(update(from, event.clientX - x, event.clientY - y));
    },
  });

  // La barre de titre reste toujours à portée de souris.
  const move = (from: Rect, dx: number, dy: number): Rect => {
    const { width, height } = area();
    return { ...from, x: Math.max(60 - from.width, Math.min(width - 60, from.x + dx)), y: Math.max(0, Math.min(height - 20, from.y + dy)) };
  };

  const isPlain = !isMinimized && !isMaximized;
  const place = isMaximized && !isMinimized ? { left: 0, top: 0, width: '100%', height: '100%' } : { left: rect.x, top: rect.y, width: rect.width, height: rect.height };
  const small = { left: child.id === 'album' ? 0 : MINIMIZED.width, bottom: 0, ...MINIMIZED };

  return (
    <section
      role="group"
      aria-label={title}
      className={styles.child}
      data-inactive={isActive ? undefined : ''}
      data-maximized={isMaximized && !isMinimized ? '' : undefined}
      style={{ ...(isMinimized ? small : place), zIndex }}
      onPointerDownCapture={onActivate}
      onFocus={onActivate}
    >
      {/* Agrandie, elle prête son titre et ses boutons à la fenêtre de l'Album. */}
      {(isPlain || isMinimized) && (
        <div className={styles.childTitle} {...(isPlain ? drag(move) : {})} onDoubleClick={isMinimized ? onRestore : undefined}>
          <TitleBar
            options={{
              title,
              icon: <img src={icon} alt="" />,
              isActive,
              buttons: {
                minimize: { visible: !isMinimized, enabled: true, action: onMinimize },
                maximize: { visible: true, enabled: true, action: isMinimized ? onRestore : onMaximize },
                close: { visible: true, enabled: false },
              },
            }}
          />
        </div>
      )}
      {!isMinimized && <div className={styles.childBody}>{children}</div>}
      {isPlain && <div className={styles.childBottom} />}
      {isPlain && EDGES.map((edge: Edge) => <div key={edge} className={styles.edge} data-edge={edge} {...drag((from, dx, dy) => resize(from, edge, dx, dy))} />)}
    </section>
  );
};

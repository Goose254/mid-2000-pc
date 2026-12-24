import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from 'zustand';
import styles from './program.module.scss';

import { useWindowsStore } from '@/common/stores/windowsStore';
import type { ProgramProcess } from '../runtime/ProgramProcess';
import type { ProgramControl } from '../runtime/view';
import { useMouseCapture } from './useMouseCapture';

const ACTIONS = { down: 0, move: 1, up: 2 };
const RIGHT_BUTTON = 4;

/** Surface de dessin : la toile appartient au programme, elle est seulement posée ici. */
export const Surface: React.FC<{ process: ProgramProcess; control: ProgramControl }> = ({ process, control }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { id, box } = control;
  const [, , width, height] = box;
  // Une question ou une autre fenêtre au premier plan : l'image reprend sa place.
  const isFront = useWindowsStore((state) => state.windows.some((window) => window.id === process.windowId && window.isActive));
  const isFree = useStore(process.view, ({ dialogs }) => dialogs.length === 0) && isFront;
  const isFullScreen = useStore(process.view, ({ fullScreen }) => fullScreen === id) && isFree;
  const captures = useStore(process.view, (view) => view.captures === id);
  useMouseCapture(ref, process, captures && isFree, isFullScreen);

  useLayoutEffect(() => {
    ref.current?.replaceChildren(process.surface(id, width, height));
  }, [process, id, width, height, isFullScreen]);

  /** Dernière position de la souris, envoyée une fois par image au plus. */
  const pending = useRef<{ x: number; y: number; right: boolean } | null>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const send = (action: keyof typeof ACTIONS, { x, y, right }: { x: number; y: number; right: boolean }) =>
    process.send({ kind: 'mouse', id, b: ACTIONS[action] + (right ? RIGHT_BUTTON : 0), c: x, d: y });
  const flush = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    if (pending.current) send('move', pending.current);
    pending.current = null;
  };
  const at = (event: React.PointerEvent) => {
    const { left, top } = event.currentTarget.getBoundingClientRect();
    return { x: Math.floor(event.clientX - left), y: Math.floor(event.clientY - top), right: event.button === 2 || (event.buttons & 2) !== 0 };
  };

  const picture = (
    <div
      ref={ref}
      className={styles.surface}
      data-surface={id}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (captures) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        flush();
        send('down', at(event));
      }}
      onPointerMove={(event) => {
        if (captures) return;
        pending.current = at(event);
        if (!frame.current) frame.current = requestAnimationFrame(flush);
      }}
      onPointerUp={(event) => {
        if (captures) return;
        flush();
        send('up', at(event));
      }}
    />
  );
  if (!isFullScreen) return picture;
  return createPortal(
    <div className={styles.fullScreen} style={{ '--ratio': width / height } as React.CSSProperties}>
      <div>{picture}</div>
    </div>,
    document.body
  );
};

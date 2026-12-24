import { RefObject, useEffect, useRef } from 'react';

import type { ProgramProcess } from '../runtime/ProgramProcess';

/** Bouton d'un événement, tel qu'il se cumule dans `buttons`. */
const BUTTONS = [1, 4, 2];

/**
 * Souris d'un jeu : un clic dans l'image la retient, et ses mouvements vont au
 * programme. Échap la rend ; le navigateur garde alors la touche pour lui, donc
 * on la répète au jeu, qui ouvre son menu.
 */
export const useMouseCapture = (ref: RefObject<HTMLElement | null>, process: ProgramProcess, isWanted: boolean, isFullScreen: boolean): void => {
  const wanted = useRef(isWanted);
  wanted.current = isWanted;

  useEffect(() => {
    const element = ref.current;
    if (!element || !isWanted) return;
    /** Le navigateur refuse de retenir la souris : ses mouvements au-dessus de l'image suffisent. */
    let isFree = false;
    let buttons = 0;
    let moved = [0, 0];
    let frame = 0;
    let hadLock = false;
    const isLocked = () => document.pointerLockElement === element;

    const send = (wheel = 0) => {
      cancelAnimationFrame(frame);
      frame = 0;
      process.send({ kind: 'motion', id: wheel, b: buttons, c: Math.round(moved[0]), d: Math.round(moved[1]) });
      moved = [0, 0];
    };
    const capture = async (isClick: boolean) => {
      try {
        await element.requestPointerLock();
      } catch {
        isFree = isClick;
      }
    };
    const handleDown = (event: PointerEvent) => {
      if (!isLocked()) {
        void capture(true);
        // Le premier clic prend la souris, il ne tire pas.
        if (!isFree) return;
      }
      event.preventDefault();
      buttons |= BUTTONS[event.button] ?? 0;
      send();
    };
    const handleUp = (event: PointerEvent) => {
      const left = buttons & ~(BUTTONS[event.button] ?? 0);
      if (left === buttons) return;
      buttons = left;
      send();
    };
    const handleMove = (event: PointerEvent) => {
      // Un deuxième bouton n'arrive pas par « pointerdown ».
      if (event.button >= 0) (event.buttons & BUTTONS[event.button] ? handleDown : handleUp)(event);
      if (!isLocked() && !(isFree && element.contains(event.target as Node))) return;
      moved = [moved[0] + event.movementX, moved[1] + event.movementY];
      if (!frame) frame = requestAnimationFrame(() => send());
    };
    const handleWheel = (event: WheelEvent) => {
      if (!isLocked() && !isFree) return;
      event.preventDefault();
      send(Math.sign(event.deltaY));
    };
    const handleLock = () => {
      if (isLocked()) {
        isFree = false;
        hadLock = true;
        process.hadMouse = true;
        return;
      }
      if (!hadLock) return;
      hadLock = false;
      buttons = 0;
      send();
      if (!wanted.current) return;
      process.send({ kind: 'press', data: 'Escape\nEscape' });
      process.send({ kind: 'release', data: 'Escape\nEscape' });
    };

    element.addEventListener('pointerdown', handleDown);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointermove', handleMove);
    element.addEventListener('wheel', handleWheel, { passive: false });
    document.addEventListener('pointerlockchange', handleLock);
    // Au sortir du menu du jeu, la souris revient sans nouveau clic si le navigateur veut bien.
    if (process.hadMouse) void capture(false);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointermove', handleMove);
      element.removeEventListener('wheel', handleWheel);
      document.removeEventListener('pointerlockchange', handleLock);
      if (isLocked()) document.exitPointerLock();
      if (buttons) process.send({ kind: 'motion' });
    };
    // En plein écran, l'image est un autre élément.
  }, [ref, process, isWanted, isFullScreen]);
};

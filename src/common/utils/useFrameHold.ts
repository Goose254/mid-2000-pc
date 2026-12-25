import { RefObject, useEffect } from 'react';

/** Un cadre avale la souris : une fenêtre tirée ou étirée au-dessus de lui la perdrait. Il la rend le temps du geste. */
export const useFrameHold = (frame: RefObject<HTMLIFrameElement>): void => {
  useEffect(() => {
    const hold = (event: PointerEvent) => event.isTrusted && frame.current?.style.setProperty('pointer-events', 'none');
    const release = () => frame.current?.style.removeProperty('pointer-events');
    window.addEventListener('pointerdown', hold, true);
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
    return () => {
      window.removeEventListener('pointerdown', hold, true);
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
    };
  }, [frame]);
};

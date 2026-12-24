import React, { useEffect, useRef } from 'react';
import styles from './remoteDesktop.module.scss';

import type { EndReason } from '@/common/network/session';
import { eventPosition } from '@/common/screen/virtualScreen';

interface RemoteScreenProps {
  title: string;
  onEnd: (reason: EndReason) => void;
}

/** Ce que la souris fait dans l'image, et que les fenêtres et les menus d'ici doivent savoir. */
const FORWARDED = ['pointerdown', 'mousedown', 'pointermove'] as const;

/** Le bureau de l'autre ordinateur, pour de vrai : c'est la page de SALON, qui tourne ici. */
export const RemoteScreen = React.forwardRef<HTMLIFrameElement, RemoteScreenProps>(({ title, onEnd }, ref) => {
  const own = useRef<HTMLIFrameElement | null>(null);
  const latest = useRef(onEnd);
  latest.current = onEnd;

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source === own.current?.contentWindow && event.data?.type === 'mid2000:remote-ended') latest.current(event.data.reason);
    };
    // Une fenêtre tirée au-dessus de l'image garderait sinon la souris prisonnière.
    const release = () => own.current?.style.removeProperty('pointer-events');
    const hold = (event: PointerEvent) => event.isTrusted && own.current?.style.setProperty('pointer-events', 'none');
    window.addEventListener('message', receive);
    window.addEventListener('pointerdown', hold, true);
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
    return () => {
      window.removeEventListener('message', receive);
      window.removeEventListener('pointerdown', hold, true);
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
    };
  }, []);

  const listen = () => {
    const screen = own.current;
    const remote = screen?.contentWindow;
    if (!screen || !remote) return;
    remote.focus();
    FORWARDED.forEach((type) =>
      remote.addEventListener(
        type,
        (event) => {
          const { left, top } = screen.getBoundingClientRect();
          const init = { bubbles: true, ...eventPosition(left + event.clientX, top + event.clientY), button: event.button };
          screen.dispatchEvent(type === 'mousedown' ? new MouseEvent(type, init) : new PointerEvent(type, init));
        },
        true
      )
    );
  };

  return (
    <iframe
      ref={(element) => {
        own.current = element;
        if (typeof ref === 'function') ref(element);
        else if (ref) ref.current = element;
      }}
      className={styles.screen}
      aria-label={title}
      src={`${window.location.pathname}?pc=salon`}
      allow="clipboard-read; clipboard-write; fullscreen; autoplay"
      onLoad={listen}
    />
  );
});
RemoteScreen.displayName = 'RemoteScreen';

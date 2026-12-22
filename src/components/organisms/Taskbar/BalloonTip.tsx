import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import styles from './BalloonTip.module.scss';

import { useBalloonStore } from '@/common/stores/balloonStore';
import { DialogIcon } from '@/components/organisms/Dialog/MessageBox';

const VISIBLE_MS = 12_000;
/** Distance de la pointe au bord droit de la bulle. */
const TIP = 20;

/** Bulle jaune qui sort d'une icône de la zone de notification. */
export const BalloonTip: React.FC = () => {
  const { t } = useTranslation('common', { keyPrefix: 'dialog' });
  const { balloon, close } = useBalloonStore();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!balloon) return;
    const timer = window.setTimeout(close, VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [balloon, close]);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !balloon) return;
    const anchor = document.querySelector(`[data-tray="${balloon.anchor}"]`) ?? document.querySelector('[data-clock], [data-taskbar]');
    const rect = anchor?.getBoundingClientRect();
    const target = rect ? rect.left + rect.width / 2 : window.innerWidth - 20;
    const right = Math.max(4, window.innerWidth - target - TIP);
    element.style.right = `${right}px`;
    element.style.bottom = `${window.innerHeight - (rect?.top ?? window.innerHeight - 30) + 14}px`;
    element.style.setProperty('--tip', `${Math.max(6, window.innerWidth - right - target)}px`);
  }, [balloon]);

  if (!balloon) return null;
  const click = () => {
    close();
    balloon.onClick?.();
  };
  return createPortal(
    <div ref={ref} className={styles.balloon} role="status" data-balloon={balloon.anchor}>
      <div className={styles.title}>
        {balloon.icon && <DialogIcon kind={balloon.icon} />}
        {balloon.title}
      </div>
      <button type="button" className={styles.text} onClick={click}>
        {balloon.text}
      </button>
      <button type="button" className={styles.close} aria-label={t('close')} onClick={close} />
    </div>,
    document.querySelector('[data-desktop]') ?? document.body
  );
};

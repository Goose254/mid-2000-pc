import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './TooltipLayer.module.scss';

import { WHATS_THIS_EVENT } from '@/common/utils/whatsThis';

/** Survol nécessaire avant qu'une info-bulle s'affiche (ms). */
const SHOW_DELAY_MS = 500;
/** Durée d'affichage (ms). */
const VISIBLE_MS = 5000;
/** Hauteur du pointeur : la bulle se place dessous (px). */
const CURSOR_HEIGHT = 20;

/** Boutons des boîtes de dialogue que l'aide « ? » sait expliquer. */
const EXPLAINED = ['ok', 'cancel', 'apply'] as const;

interface Tooltip {
  text: string;
  x: number;
  y: number;
}

/**
 * Info-bulles jaunes, à la place de celles du navigateur, pour tout attribut `title`.
 * L'attribut est mis de côté le temps du survol, sinon les deux s'afficheraient.
 */
export const TooltipLayer: React.FC = () => {
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const { t } = useTranslation('common');

  // Aide « ? » d'une barre de titre : le pointeur prend un point d'interrogation
  // et le clic suivant explique ce qu'il vise au lieu de l'actionner.
  useEffect(() => {
    const root = document.documentElement;
    const isAsking = () => root.hasAttribute('data-whats-this');
    const stop = () => root.removeAttribute('data-whats-this');
    const start = () => root.setAttribute('data-whats-this', '');
    const swallow = (event: Event) => {
      if (!isAsking()) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const explain = (event: MouseEvent) => {
      if (!isAsking()) return;
      swallow(event);
      stop();
      const target = event.target as Element;
      const label = target.closest('button')?.textContent?.trim();
      const known = EXPLAINED.find((name) => t(`dialog.${name}`) === label);
      const own = target.closest<HTMLElement>('[title]')?.title;
      setTooltip({ text: known ? t(`whatsThis.${known}`) : own || t('whatsThis.none'), x: event.clientX, y: event.clientY - CURSOR_HEIGHT });
    };
    const handleKey = (event: KeyboardEvent) => {
      if (isAsking() && event.key === 'Escape') {
        swallow(event);
        stop();
      }
    };

    window.addEventListener(WHATS_THIS_EVENT, start);
    window.addEventListener('pointerdown', swallow, true);
    window.addEventListener('mousedown', swallow, true);
    window.addEventListener('click', explain, true);
    window.addEventListener('keydown', handleKey, true);
    return () => {
      stop();
      window.removeEventListener(WHATS_THIS_EVENT, start);
      window.removeEventListener('pointerdown', swallow, true);
      window.removeEventListener('mousedown', swallow, true);
      window.removeEventListener('click', explain, true);
      window.removeEventListener('keydown', handleKey, true);
    };
  }, [t]);

  useEffect(() => {
    let owner: HTMLElement | null = null;
    let text = '';
    let lendsLabel = false;
    let pointer = { x: 0, y: 0 };
    let timer: ReturnType<typeof setTimeout>;

    const hide = () => {
      clearTimeout(timer);
      setTooltip(null);
    };
    const release = () => {
      hide();
      if (!owner) return;
      // React a pu poser un nouveau titre entre-temps : le sien l'emporte.
      if (!owner.hasAttribute('title')) owner.setAttribute('title', text);
      if (lendsLabel) owner.removeAttribute('aria-label');
      owner = null;
    };
    const handleOver = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const target = event.target as Element;
      if (owner?.contains(target)) return;
      release();
      const next = target.closest<HTMLElement>('[title]');
      if (!next?.title) return;
      owner = next;
      text = next.title;
      // Un bouton sans texte garde son nom pour les lecteurs d'écran.
      lendsLabel = !next.hasAttribute('aria-label') && !next.textContent?.trim();
      if (lendsLabel) next.setAttribute('aria-label', text);
      next.removeAttribute('title');
      timer = setTimeout(() => {
        if (!owner?.isConnected) return;
        setTooltip({ text, ...pointer });
        timer = setTimeout(hide, VISIBLE_MS);
      }, SHOW_DELAY_MS);
    };
    const handleMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
    };

    document.addEventListener('pointerover', handleOver);
    document.addEventListener('pointermove', handleMove);
    document.documentElement.addEventListener('pointerleave', release);
    window.addEventListener('pointerdown', hide, true);
    window.addEventListener('keydown', hide, true);
    return () => {
      release();
      document.removeEventListener('pointerover', handleOver);
      document.removeEventListener('pointermove', handleMove);
      document.documentElement.removeEventListener('pointerleave', release);
      window.removeEventListener('pointerdown', hide, true);
      window.removeEventListener('keydown', hide, true);
    };
  }, []);

  // La bulle reste entière à l'écran ; en bas, elle passe au-dessus du pointeur.
  useLayoutEffect(() => {
    const element = bubble.current;
    if (!element || !tooltip) return;
    const { width, height } = element.getBoundingClientRect();
    const below = tooltip.y + CURSOR_HEIGHT;
    element.style.left = `${Math.max(0, Math.min(tooltip.x, window.innerWidth - width - 2))}px`;
    element.style.top = `${below + height > window.innerHeight ? tooltip.y - height - 4 : below}px`;
  }, [tooltip]);

  return tooltip && (
    <div ref={bubble} role="tooltip" className={styles.tooltip}>
      {tooltip.text}
    </div>
  );
};

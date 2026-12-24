import { RefObject, useEffect } from 'react';

const COLORS = ['#fff', '#ffe14a', '#ff7ad1', '#7ae9ff', '#b6ff7a', '#c79bff'];
/** Écart entre deux étincelles, en pixels ; il se resserre avec le nombre d'exemplaires. */
const GAP = 26;

/** Paillettes que la souris sème sur la page ; le 1er avril, ce sont des poissons. */
export const useGlitter = (pageRef: RefObject<HTMLElement>, count: number, sign?: string): void => {
  useEffect(() => {
    const page = pageRef.current;
    if (!page || count === 0) return;
    const gap = Math.max(5, GAP - count);
    let last = { x: 0, y: 0 };
    const handleMove = ({ clientX, clientY }: PointerEvent) => {
      if (Math.hypot(clientX - last.x, clientY - last.y) < gap) return;
      last = { x: clientX, y: clientY };
      const { left, top, width } = page.getBoundingClientRect();
      const scale = page.offsetWidth / width || 1;
      const spark = document.createElement('i');
      spark.className = 'spark';
      spark.textContent = sign ?? ['✦', '✧', '*', '+'][Math.floor(Math.random() * 4)];
      Object.assign(spark.style, {
        left: `${(clientX - left) * scale + Math.random() * 12 - 6}px`,
        top: `${(clientY - top) * scale + Math.random() * 12 - 2}px`,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        fontSize: `${11 + Math.random() * 12}px`,
      });
      spark.addEventListener('animationend', () => spark.remove());
      page.append(spark);
    };
    page.addEventListener('pointermove', handleMove);
    return () => {
      page.removeEventListener('pointermove', handleMove);
      page.querySelectorAll('.spark').forEach((spark) => spark.remove());
    };
  }, [pageRef, count, sign]);
};

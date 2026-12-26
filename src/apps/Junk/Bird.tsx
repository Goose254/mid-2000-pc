import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './junk.module.scss';

import { tone } from '@/apps/Shareware/sound';
import { systemDate } from '@/common/utils/systemClock';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';

const SONG_MS = 1600;
const QUARTER = 15;

/** Quatre notes qui montent, puis un trille. */
const sing = (): void => {
  [2600, 3100, 2800, 3600].forEach((frequency, index) => tone(frequency, 0.12, 0.12, index * 0.16, frequency * 1.18));
  for (let index = 0; index < 7; index += 1) tone(index % 2 ? 3300 : 3900, 0.09, 0.07, 0.72 + index * 0.075, index % 2 ? 3700 : 3400);
};

/** L'oiseau et l'heure, dans un coin du Bureau, sous les fenêtres. */
export const Bird: React.FC<{ onQuit: () => void }> = ({ onQuit }) => {
  const { t } = useTranslation('Junk', { keyPrefix: 'bird' });
  const [now, setNow] = useState(systemDate);
  const [isSinging, setIsSinging] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);

  const chirp = useCallback(() => {
    sing();
    setIsSinging(true);
  }, []);
  useEffect(() => {
    if (!isSinging) return;
    const timer = window.setTimeout(() => setIsSinging(false), SONG_MS);
    return () => window.clearTimeout(timer);
  }, [isSinging]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(systemDate()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const quarter = Math.floor(now.getMinutes() / QUARTER) + now.getHours() * 4;
  const [sungAt, setSungAt] = useState(quarter);
  useEffect(() => {
    if (sungAt === quarter) return;
    setSungAt(quarter);
    chirp();
  }, [sungAt, quarter, chirp]);

  const time = [now.getHours(), now.getMinutes()].map((part) => String(part).padStart(2, '0')).join(':');
  return (
    <>
      <button
        type="button"
        className={styles.bird}
        data-singing={isSinging ? '' : undefined}
        aria-label={t('label', { time })}
        title={t('hint')}
        onClick={chirp}
        onContextMenu={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setMenu({ x: event.clientX, y: event.clientY });
        }}
      >
        <svg viewBox="0 0 150 130" width="150" height="130" aria-hidden="true">
          <path d="M4 104q60-14 142 4" stroke="#6b4522" strokeWidth="9" fill="none" strokeLinecap="round" />
          <path d="M108 100q14-20 30-22M30 100Q22 84 10 82" stroke="#6b4522" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M136 78q-16-12-20 4 12 8 20-4zM10 82q14-12 20 2-10 10-20-2z" fill="#5f9a3e" />
          <path d="M100 62l40-20-22 40z" fill="#54402f" />
          <g className={styles.body}>
            <ellipse cx="74" cy="66" rx="40" ry="34" fill="#7a624c" />
            <path d="M70 60q34-10 42 12-20 22-44 8z" fill="#604a38" />
            <path d="M42 58q-2 40 32 42 24-2 20-24Q88 46 62 40q-18 2-20 18z" fill="#e8662a" />
            <path d="M58 92q16 12 34 2-4-10-18-10t-16 8z" fill="#f4ecdf" />
            <g className={styles.head}>
              <circle cx="54" cy="38" r="22" fill="#7a624c" />
              <path d="M34 34q8-10 22-6 8 20-2 30-20 4-22-14z" fill="#e8662a" />
              <circle cx="48" cy="33" r="4" fill="#111" />
              <circle cx="46.500" cy="31.500" r="1.300" fill="#fff" />
              <path className={styles.beak} d="M33 36 16 34l16 7z" fill="#e2b13c" />
              <path d="M33 38 19 43l15 1z" fill="#c4922a" />
            </g>
          </g>
          <path d="M68 98v8M84 98v8" stroke="#4a3420" strokeWidth="3" />
        </svg>
        <time>{time}</time>
        {isSinging && <span aria-hidden="true">♪ ♫</span>}
      </button>
      {menu && (
        <ContextMenu {...menu} onClose={() => setMenu(null)}>
          <MenuItem label={t('sing')} onClick={chirp} />
          <MenuItem label={t('quit')} onClick={onQuit} />
        </ContextMenu>
      )}
    </>
  );
};

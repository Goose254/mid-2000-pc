import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';
import { tried } from '@/common/tips/triedStore';

const PERIODS = { slowest: 2400, fastest: 400 };
const DEFAULT_MS = 1060;

/** Fréquence de clignotement du curseur ; tout à gauche, il ne clignote plus. */
export const CaretBlink: React.FC<{ value: number | null; onChange: (value: number) => void }> = ({ value, onChange }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'keyboard' });
  const period = value ?? DEFAULT_MS;
  const isSteady = value === 0;
  return (
    <div className={styles.slider}>
      <span className={`${styles.caret} ${isSteady ? styles.steady : ''}`} style={{ '--blink': `${period}ms` } as React.CSSProperties} />
      <span>{t('none')}</span>
      <input
        type="range"
        data-ticks=""
        min={0}
        max={PERIODS.slowest - PERIODS.fastest}
        step={100}
        aria-label={t('caret')}
        value={isSteady ? 0 : PERIODS.slowest - period}
        onChange={({ target }) => {
          onChange(target.value === '0' ? 0 : PERIODS.slowest - Number(target.value));
          tried('curseur-clignotant');
        }}
      />
      <span>{t('fast')}</span>
    </div>
  );
};

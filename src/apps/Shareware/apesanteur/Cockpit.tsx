import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './apesanteur.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import type { Flight } from './flight';
import { drawingOf, PLACES } from './places';

/** Poste de commande ; il flotte comme le reste. */
export const Cockpit: React.FC<{ flight: Flight; onLand: () => void }> = ({ flight, onLand }) => {
  const { t, i18n } = useTranslation('Shareware', { keyPrefix: 'apesanteur' });
  const { place, coffee } = flight.useState();
  const { gravity } = PLACES.find(({ id }) => id === place)!;
  const reading = new Intl.NumberFormat(i18n.language, { minimumFractionDigits: 2 }).format(gravity).replace('-', '\u2212');
  return (
    <div className={styles.cockpit}>
      <div className={styles.sky} role="radiogroup" aria-label={t('gravity')}>
        {PLACES.map(({ id }) => (
          <button key={id} type="button" role="radio" aria-checked={id === place} className={styles.place} onClick={() => flight.go(id)}>
            <img src={drawingOf(id)} alt="" draggable={false} />
            {t(`place.${id}`)}
          </button>
        ))}
      </div>
      <div className={styles.dial}>
        <b>{reading} g</b>
        <span>{t(`note.${place}`)}</span>
      </div>
      <p className={styles.hint}>{t('hint')}</p>
      <div className={styles.buttons}>
        <Button type="button" onClick={() => flight.spill()}>
          {t('spill')}
        </Button>
        <span className={styles.coffee}>{coffee === null ? '' : coffee > 0 ? t('coffee', { share: Math.max(1, Math.round(coffee * 100)) }) : t('dry')}</span>
        <Button type="button" onClick={onLand}>
          {t('land')}
        </Button>
      </div>
    </div>
  );
};

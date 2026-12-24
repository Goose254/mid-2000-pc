import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './casse.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { FINDS } from './innards';
import type { Damage } from './wreck';

/** Tarifs de Sandrine, en euros. */
const RATES = { hits: 35, pieces: 48, sawn: 22, burnt: 6.5, termites: 4, paint: 9, travel: 45 };
/** Largeur d'un écran de 17 pouces, en mètres. */
const SCREEN_WIDTH = 0.34;
/** Surface d'un trou fait par le feu, en pixels carrés. */
const BURN = 200;
const SPLAT_LITRES = 0.05;

interface QuoteProps {
  damage: Damage;
  onAgain: () => void;
  onClose: () => void;
}

/** L'addition : tout ce qu'on vient de casser, puis la remise. */
export const Quote: React.FC<QuoteProps> = ({ damage, onAgain, onClose }) => {
  const { t, i18n } = useTranslation('Shareware', { keyPrefix: 'cassebureau' });
  const [number] = React.useState(() => `2005-${Math.floor(100 + Math.random() * 900)}`);
  const isEnglish = i18n.language.startsWith('en');
  const money = (amount: number) => new Intl.NumberFormat(i18n.language, { style: 'currency', currency: isEnglish ? 'USD' : 'EUR' }).format(amount);
  const decimal = (value: number) => new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(value);

  const length = (damage.sawn / window.innerWidth) * SCREEN_WIDTH;
  const share = (damage.burnt * BURN * 100) / (window.innerWidth * window.innerHeight);
  const litres = damage.splats * SPLAT_LITRES;
  const lines: [string, number][] = [
    [t('quote.hits', { count: damage.hits }), damage.hits * RATES.hits],
    [t('quote.pieces', { count: damage.pieces }), damage.pieces * RATES.pieces],
    [t('quote.sawn', { length: decimal(Math.max(0.1, length)) }), length * RATES.sawn],
    [t('quote.burnt', { share: decimal(Math.max(0.1, share)) }), share * RATES.burnt * 10],
    [t('quote.termites', { count: damage.termites }), damage.termites * RATES.termites],
    [t('quote.paint', { litres: decimal(Math.max(0.1, litres)) }), litres * RATES.paint],
  ].filter((line): line is [string, number] => Number(line[1]) > 0);
  const total = lines.reduce((sum, [, amount]) => sum + amount, RATES.travel);
  const found = damage.found.map((id) => t(`finds.${id}.name`)).join(', ');

  return (
    <div className={styles.quote}>
      <div className={styles.paper}>
        <header>
          <b>{t('quote.from')}</b>
          <span>{t('quote.number', { number })}</span>
        </header>
        <table>
          <thead>
            <tr>
              <th>{t('quote.what')}</th>
              <th>{t('quote.amount')}</th>
            </tr>
          </thead>
          <tbody>
            {[...lines, [t('quote.travel'), RATES.travel] as [string, number]].map(([label, amount]) => (
              <tr key={label}>
                <td>{label}</td>
                <td>{money(amount)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>{t('quote.total')}</td>
              <td>{money(total)}</td>
            </tr>
            <tr>
              <td>{t('quote.discount')}</td>
              <td>{money(-total)}</td>
            </tr>
            <tr>
              <th>{t('quote.due')}</th>
              <th>{money(0)}</th>
            </tr>
          </tfoot>
        </table>
        <p>{damage.found.length === FINDS.length ? t('quote.all') : damage.found.length > 0 ? t('quote.found', { list: found }) : t('quote.none')}</p>
        <p>{t('quote.done')}</p>
      </div>
      <div className={styles.answers}>
        <Button type="button" onClick={onAgain}>{t('quote.again')}</Button>
        <Button type="button" data-autofocus="" onClick={onClose}>{t('quote.close')}</Button>
      </div>
    </div>
  );
};

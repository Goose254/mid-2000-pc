import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './heavyWeather.module.scss';

import type { Game } from '../game';
import { MAX_WIND, RESCUES } from '../rules';

/** Voiles et cheminées : une silhouette par navire. */
const HULLS: Record<(typeof RESCUES)[number]['id'], string> = {
  trawler: 'M2 14h22l-3 5H5zM8 14V8h6v6M17 14V4',
  sloop: 'M4 15h18l-3 4H7zM12 14V2l8 11zM11 13V5l-6 8z',
  schooner: 'M2 15h22l-3 4H5zM8 14V4l5 9zM15 14V2l7 11zM7 13V7l-4 6z',
  cargo: 'M1 13h24l-2 6H3zM4 13V9h5v4M10 13v-3h5v3M18 13V5h4v8',
  tug: 'M4 13h19l-2 6H6zM9 13V8h7v5M12 8V3h3v5',
  ferry: 'M1 14h24l-3 5H4zM4 14v-4h18v4M7 10V7h12v3M15 7V3h3v4',
};

/** Livre de bord : scores, message, sauvetage, port et vent. Redessiné quand la partie change. */
export const Panel: React.FC<{ game: Game; version: number }> = ({ game }) => {
  const { t, i18n } = useTranslation('HeavyWeather');
  const number = (value: number) => value.toLocaleString(i18n.language);
  const { message, player } = game;
  const values: Record<string, string | number> = { ...message.values };
  if (typeof values.ship === 'string') values.ship = t(`ship.${values.ship}`);
  if (typeof values.points === 'number') values.points = number(values.points);
  const rescue = game.rescue >= 0 ? RESCUES[game.rescue] : null;

  return (
    <aside className={styles.panel}>
      <h2 className={styles.title}>{t('name')}</h2>
      <ol className={styles.players}>
        {game.players.map((entry, index) => (
          <li key={index} className={index === game.current && game.phase !== 'over' ? styles.current : undefined}>
            <span>{t('panel.player', { player: index + 1 })}</span>
            <output data-score={index}>{number(entry.score)}</output>
          </li>
        ))}
      </ol>
      <p className={styles.ball}>
        {t('panel.ball', { ball: player.ball })}
        {player.extraBalls > 0 && ` + ${player.extraBalls}`}
      </p>
      <p className={`${styles.message} ${game.isTilted ? styles.alert : ''}`} role="status">
        {t(`message.${message.key}`, values)}
      </p>
      <div className={styles.rescue}>
        {rescue && (
          <>
            <strong>{t(`ship.${rescue.id}`)}</strong>
            <span>{t('panel.progress', { count: game.rescueCount, total: rescue.count })}</span>
            <span>{t('panel.time', { seconds: Math.ceil(game.rescueLeft) })}</span>
          </>
        )}
        {game.isStorm && (
          <>
            <strong>{t('panel.storm')}</strong>
            <span>{t('panel.time', { seconds: Math.ceil(game.stormLeft) })}</span>
          </>
        )}
      </div>
      <h3>{t('panel.harbour')}</h3>
      <ul className={styles.harbour}>
        {RESCUES.map(({ id }, index) => (
          <li key={id} title={t(`ship.${id}`)} className={player.rescued & (1 << index) ? styles.safe : game.rescue === index ? styles.lost : undefined}>
            <svg viewBox="0 0 26 21" width="26" height="21" aria-hidden="true">
              <path d={HULLS[id]} />
            </svg>
          </li>
        ))}
      </ul>
      <h3>{t('panel.wind', { wind: player.wind })}</h3>
      <div className={styles.wind} aria-hidden="true">
        {Array.from({ length: MAX_WIND }, (_, index) => (
          <span key={index} className={index < player.wind ? styles.blowing : undefined} style={{ height: 6 + index * 1.5 }} />
        ))}
      </div>
      <p className={styles.windName}>{t(`wind.${player.wind}`)}</p>
    </aside>
  );
};

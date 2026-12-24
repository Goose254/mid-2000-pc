import React from 'react';
import i18n from 'i18next';
import styles from './workshop.module.scss';

import { unlockAll, useLicencesStore } from '@/apps/Shareware/licences';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { reputationOf } from '../../engine/game';
import { ALL_TROPHIES } from '../../engine/trophies';
import { trophyGoal, trophyName } from '../../names';
import { useHomePageStore } from '../../store';
import { amount, gameText } from '../../texts';
import { Cup } from './icons';

/** Trophées, chiffres et réglages de la page. */
export const HonoursTab: React.FC<{ onErase: () => void }> = ({ onErase }) => {
  const trophies = useHomePageStore(({ game }) => game.trophies);
  // Les chiffres se relisent une fois par seconde.
  useHomePageStore(() => Math.floor(Date.now() / 1000));
  const { game, world } = useHomePageStore.getState();
  const unlocksAll = useLicencesStore(({ settings }) => settings.unlocksAll);
  const earned = new Set(trophies);
  const figures: [string, string][] = [
    ['allTime', amount(game.allTime)],
    ['handMade', amount(game.handMade)],
    ['popups', amount(game.popups)],
    ['rebuilds', amount(game.rebuilds)],
    ['since', new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short' }).format(game.createdAt)],
  ];
  return (
    <>
      <section>
        <h3>{gameText('honours.trophies', { count: trophies.length, total: ALL_TROPHIES.length })}</h3>
        <div className={styles.cups}>
          {ALL_TROPHIES.map((id) => {
            const isEarned = earned.has(id);
            const goal = trophyGoal(id);
            return (
              <span key={id} data-trophy={isEarned ? id : undefined} title={[isEarned ? trophyName(id) : gameText('honours.hidden'), goal].filter(Boolean).join('\n')}>
                <Cup isEarned={isEarned} />
              </span>
            );
          })}
        </div>
        <p title={gameText('honours.reputationNote')}><b>{gameText('honours.reputation', { value: Math.round(reputationOf(game, world) * 100) })}</b></p>
      </section>
      <section>
        <h3>{gameText('honours.stats')}</h3>
        <dl className={styles.stats}>
          {figures.map(([label, value]) => (
            <React.Fragment key={label}>
              <dt>{gameText(`honours.${label}`)}</dt>
              <dd>{value}</dd>
            </React.Fragment>
          ))}
        </dl>
      </section>
      <section>
        <h3>{gameText('workshop.programs')}</h3>
        <div className={styles.unlock}>
          <Checkbox checked={unlocksAll} onChange={({ target }) => unlockAll(target.checked)} label={<b>{gameText('workshop.unlock')}</b>} />
        </div>
        <p>{gameText('workshop.unlockNote')}</p>
        <button type="button" className={styles.action} onClick={onErase}>{gameText('honours.erase')}</button>
      </section>
    </>
  );
};

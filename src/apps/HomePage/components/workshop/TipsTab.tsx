import React, { useEffect, useState } from 'react';
import styles from './workshop.module.scss';

import { Tip, useInventory } from '@/common/tips/inventory';
import { useTriedStore } from '@/common/tips/triedStore';
import { formatDelay } from '../../engine/numbers';
import { useHomePageStore } from '../../store';
import { gameText } from '../../texts';
import { BOOSTS, isMoment, minutesOf } from '../../world';

const IDEAS = 3;

/** Astuces pas encore essayées, tirées au sort. */
const drawIdeas = (tips: Tip[]): Tip[] => {
  const left = tips.filter(({ id }) => !(id in useTriedStore.getState().settings.tried));
  return Array.from({ length: Math.min(IDEAS, left.length) }, () => left.splice(Math.floor(Math.random() * left.length), 1)[0]);
};

/** Trois choses à essayer dans Windows, et ce que Windows peut faire pour la page. */
export const TipsTab: React.FC<{ onNavigate: (url: string) => void }> = ({ onNavigate }) => {
  const { tips } = useInventory();
  const tried = useTriedStore((state) => state.settings.tried);
  const [ideas, setIdeas] = useState<Tip[]>([]);
  const boosts = useHomePageStore((state) => state.boosts);
  useHomePageStore(({ boosts: running }) => (running.some(({ until }) => until) ? Math.floor(Date.now() / 1000) : 0));

  // Le tirage ne change que sur demande : une astuce essayée est cochée sur place.
  useEffect(() => setIdeas(drawIdeas(tips)), [tips]);
  const count = tips.filter(({ id }) => id in tried).length;
  const { game } = useHomePageStore.getState();

  return (
    <>
      <section>
        <p><b>{gameText('tips.progress', { count, total: tips.length })}</b></p>
        <div className={styles.gauge}><i style={{ width: `${tips.length > 0 ? (100 * count) / tips.length : 0}%` }} /></div>
        <p>{gameText('tips.effect')}</p>
      </section>
      <section>
        <h3>{gameText('tips.next')}</h3>
        {tips.length > 0 && ideas.length === 0 && <p>{gameText('tips.done')}</p>}
        {ideas.map(({ id, title, where, how }) => (
          <article key={id} className={styles.idea} data-tried={id in tried || undefined}>
            <b>{title}</b>
            <p><i>{where}</i></p>
            <p>{how}</p>
          </article>
        ))}
        <p className={styles.links}>
          <button type="button" onClick={() => setIdeas(drawIdeas(tips))}>{gameText('tips.others')}</button>
          <button type="button" onClick={() => onNavigate('http://www.astuces-xp.pc/')}>{gameText('tips.all')}</button>
        </p>
      </section>
      <section>
        <h3>{gameText('tips.boosts')}</h3>
        {BOOSTS.map((id) => {
          const running = boosts.find((boost) => boost.id === id);
          return (
            <div key={id} className={styles.boost} data-on={running ? '' : undefined}>
              <b>{gameText(`boost.${id}.name`)}</b>
              {running && <em>{running.until ? formatDelay(running.until - Date.now()) : gameText('workshop.running', { bonus: Math.round(running.bonus * 100) })}</em>}
              <p>{gameText(`boost.${id}.how`, { minutes: isMoment(id) ? minutesOf(game, id) : 0 })}</p>
            </div>
          );
        })}
      </section>
    </>
  );
};

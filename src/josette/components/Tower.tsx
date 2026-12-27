import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Tower.module.scss';

import { showComputer, useComputers } from '@/apps/HomeComputers/computers';
import { flushFs } from '@/common/fs';
import { currentMachine } from '@/common/network/machine';
import { tried } from '@/common/tips/triedStore';
import { ComputerCase } from '@/components/atoms/ComputerCase/ComputerCase';
import { giveBack, isRepaired, readVisit } from '../visit';

/** Ce qui s'affiche à la place du texte du billet. */
type Trouble = 'inUse' | 'failed' | 'closeTab' | null;

/** La page devient l'autre ordinateur, une fois celui-ci bien enregistré. */
const switchTo = async (search: string): Promise<void> => {
  await flushFs();
  window.location.assign(`${window.location.pathname}${search}`);
};

/** Retour chez soi : à l'onglet qui montre déjà l'ordinateur, sinon ici même. Un onglet ouvert à la main ne se ferme pas tout seul. */
const goHome = async (isOwnLit: boolean): Promise<Trouble> => {
  if (!isOwnLit) {
    await switchTo('');
    return null;
  }
  await flushFs();
  showComputer('bureau');
  window.close();
  return 'closeTab';
};

/**
 * L'autre tour, posée au pied du bureau : celle de Mamie Josette quand on est
 * chez soi, la sienne quand on est chez elle. On ne la voit qu'éteint : il n'y a
 * qu'un écran à brancher.
 */
export const Tower: React.FC = () => {
  const { t } = useTranslation('josette', { keyPrefix: 'tower' });
  const [isAway] = useState(() => currentMachine() === 'josette');
  const [isShown] = useState(() => isAway || (currentMachine() === 'bureau' && readVisit().isHere));
  const isOwnLit = useComputers().some(({ id, state }) => id === 'bureau' && state === 'open');
  const [isOpen, setIsOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [trouble, setTrouble] = useState<Trouble>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isOpen) panel.current?.querySelector('button')?.focus();
  }, [isOpen]);
  if (!isShown) return null;

  const work = (task: () => Promise<Trouble>) => () => {
    setIsBusy(true);
    setTrouble(null);
    task()
      .catch((error: unknown): Trouble => {
        console.error("Le branchement n'a pas abouti", error);
        return 'failed';
      })
      .then((outcome) => {
        // Sans ennui, la page est déjà en train de changer.
        if (!outcome) return;
        setTrouble(outcome);
        setIsBusy(false);
      });
  };
  const plug = work(async () => {
    const { prepareComputer } = await import('../prepare');
    const outcome = await prepareComputer();
    if (outcome !== 'ready') return outcome;
    tried('pc-josette-brancher');
    await switchTo('?pc=josette');
    return null;
  });
  const unplug = work(() => goHome(isOwnLit));
  const finish = work(async () => {
    const { examine } = await import('../verdict');
    const report = examine();
    if (!report.troubles.includes('photos') && !report.troubles.includes('photosLost')) tried('pc-josette-photos');
    if (isRepaired(report)) tried('pc-josette-rendre');
    if (report.troubles.length === 0) tried('pc-josette-parfait');
    giveBack(report, Date.now());
    return goHome(isOwnLit);
  });

  const title = t(isAway ? 'ownTitle' : 'title');
  const text = t(isAway ? (isOwnLit ? 'ownLitText' : 'ownText') : 'text');
  return (
    <aside className={styles.tower} aria-label={t(isAway ? 'own' : 'label')} onKeyDown={(event) => event.key === 'Escape' && setIsOpen(false)}>
      {isOpen && (
        <div ref={panel} className={styles.panel} role="dialog" aria-label={title}>
          <h2>{title}</h2>
          <p role={trouble ? 'alert' : undefined}>{trouble ? t(trouble) : text}</p>
          {trouble !== 'closeTab' && (isAway ? (
            <>
              <button type="button" disabled={isBusy} onClick={finish}>{t('giveBack')}</button>
              <button type="button" disabled={isBusy} onClick={unplug}>{t(isOwnLit ? 'goBack' : 'unplug')}</button>
            </>
          ) : (
            <button type="button" disabled={isBusy} onClick={plug}>{t(isBusy ? 'plugging' : 'plug')}</button>
          ))}
          <button type="button" className={styles.close} disabled={isBusy} onClick={() => setIsOpen(false)}>{t('close')}</button>
        </div>
      )}
      <button type="button" className={styles.box} aria-expanded={isOpen} aria-label={t(isAway ? 'own' : 'label')} onClick={() => setIsOpen(!isOpen)}>
        <ComputerCase model={isAway ? 'black' : 'beige'} isLit={isAway && isOwnLit} />
        <span className={isAway ? styles.tag : styles.note}>{t(isAway ? (isOwnLit ? 'ownLit' : 'ownNote') : 'note')}</span>
      </button>
    </aside>
  );
};

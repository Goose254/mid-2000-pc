import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Tower.module.scss';

import { flushFs } from '@/common/fs';
import { currentMachine } from '@/common/network/machine';
import { tried } from '@/common/tips/triedStore';
import { systemNow } from '@/common/utils/systemClock';
import { giveBack, isRepaired, readVisit } from '../visit';

const Beige: React.FC = () => (
  <svg viewBox="0 0 120 210" width="120" height="210" aria-hidden="true">
    <path d="M8 8h92l12 6v188H8z" fill="#8f866d" />
    <rect x="6" y="6" width="94" height="196" rx="3" fill="#dcd4b8" stroke="#8f866d" />
    <path d="M9 9h88v6H9z" fill="#efe9d3" />
    <g stroke="#9b9278" fill="#cfc6a8">
      <rect x="14" y="22" width="78" height="22" rx="1" />
      <rect x="14" y="48" width="78" height="22" rx="1" />
      <rect x="22" y="76" width="62" height="17" rx="1" />
    </g>
    <path d="M19 30h60M28 84h50" stroke="#2c2a22" strokeWidth="2" />
    <rect x="82" y="35" width="6" height="3" fill="#3c3a30" />
    <circle cx="28" cy="112" r="8" fill="#c8bf9f" stroke="#8b8268" />
    <circle cx="46" cy="112" r="4" fill="#c8bf9f" stroke="#8b8268" />
    <rect x="60" y="110" width="7" height="3" fill="#37503a" />
    <rect x="71" y="110" width="7" height="3" fill="#5a3a26" />
    <g stroke="#9b9278" strokeWidth="2">{[0, 1, 2, 3, 4, 5].map((row) => <path key={row} d={`M18 ${176 + row * 4}h70`} />)}</g>
    <g transform="rotate(-8 74 101)">
      <circle cx="82" cy="100" r="7.500" fill="#fff" stroke="#e0584a" strokeWidth="1.500" />
      <path d="m77.500 97-1-6 5 3h3l5-3-1 7q-1 5-5.500 5t-5.500-6z" fill="#333" />
    </g>
    <rect x="4" y="202" width="14" height="5" fill="#6b644f" />
    <rect x="90" y="202" width="14" height="5" fill="#6b644f" />
  </svg>
);

const Black: React.FC = () => (
  <svg viewBox="0 0 120 210" width="120" height="210" aria-hidden="true">
    <path d="M8 8h92l12 6v188H8z" fill="#0c0d0e" />
    <rect x="6" y="6" width="94" height="196" rx="5" fill="#2b2d31" stroke="#4b4f55" />
    <g stroke="#101113" fill="#3a3d42">
      <rect x="13" y="16" width="80" height="22" rx="1" />
      <rect x="13" y="42" width="80" height="17" rx="1" />
    </g>
    <path d="M18 24h70M28 51h50" stroke="#0a0a0b" strokeWidth="2" />
    <circle cx="53" cy="84" r="13" fill="#1a1b1d" stroke="#666b72" strokeWidth="2" />
    <path d="M53 77v7M48.500 80a6 6 0 1 0 9 0" fill="none" stroke="#7d838b" strokeWidth="2" strokeLinecap="round" />
    <path d="M22 116h62v70H22z" fill="#1b1c1f" />
    <g stroke="#3f4248" strokeWidth="3">{[0, 1, 2, 3, 4, 5, 6].map((row) => <path key={row} d={`M26 ${124 + row * 9}h54`} />)}</g>
  </svg>
);

/** Mots du billet : `failed` et `inUse` s'affichent à la place du texte. */
type Trouble = 'inUse' | 'failed' | null;

/** La page devient l'autre ordinateur, une fois celui-ci bien enregistré. */
const switchTo = async (search: string): Promise<void> => {
  await flushFs();
  window.location.assign(`${window.location.pathname}${search}`);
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
  const unplug = work(async () => {
    await switchTo('');
    return null;
  });
  const finish = work(async () => {
    const { examine } = await import('../verdict');
    const report = examine();
    if (!report.troubles.includes('photos') && !report.troubles.includes('photosLost')) tried('pc-josette-photos');
    if (isRepaired(report)) tried('pc-josette-rendre');
    if (report.troubles.length === 0) tried('pc-josette-parfait');
    giveBack(report, systemNow());
    await switchTo('');
    return null;
  });

  const key = (name: 'title' | 'text') => t(isAway ? (`own${name === 'title' ? 'Title' : 'Text'}` as const) : name);
  return (
    <aside className={styles.tower} aria-label={t(isAway ? 'own' : 'label')} onKeyDown={(event) => event.key === 'Escape' && setIsOpen(false)}>
      {isOpen && (
        <div ref={panel} className={styles.panel} role="dialog" aria-label={key('title')}>
          <h2>{key('title')}</h2>
          <p role={trouble ? 'alert' : undefined}>{trouble ? t(trouble) : key('text')}</p>
          {isAway ? (
            <>
              <button type="button" disabled={isBusy} onClick={finish}>{t('giveBack')}</button>
              <button type="button" disabled={isBusy} onClick={unplug}>{t('unplug')}</button>
            </>
          ) : (
            <button type="button" disabled={isBusy} onClick={plug}>{t(isBusy ? 'plugging' : 'plug')}</button>
          )}
          <button type="button" className={styles.close} disabled={isBusy} onClick={() => setIsOpen(false)}>{t('close')}</button>
        </div>
      )}
      <button type="button" className={styles.box} aria-expanded={isOpen} aria-label={t(isAway ? 'own' : 'label')} onClick={() => setIsOpen(!isOpen)}>
        {isAway ? <Black /> : <Beige />}
        <span className={isAway ? styles.tag : styles.note}>{t(isAway ? 'ownNote' : 'note')}</span>
      </button>
    </aside>
  );
};

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './kevin.module.scss';

import { useComputers } from '@/apps/HomeComputers/computers';
import { goHome } from '@/common/guests/leave';
import { useMessagesStore } from '@/common/network/messages';
import { whisper } from '../countdown';
import { createHand, Hand, takeOver } from '../father/hand';
import { play } from '../father/play';
import { lookAround, Say } from '../father/visit';
import type { Report } from '../verdict';
import { finish, readVisit } from '../visit';

/** `looking` : il regarde ; `verdict` : il a fini ; `after` : vous restez devant l'écran. */
type Stage = 'looking' | 'verdict' | 'after';

/** Temps de lecture d'une phrase. */
const readingMs = (text: string): number => 1100 + text.length * 42;

/** Pendant qu'il joue, Kévin s'impatiente ; c'est son père qui ferme le message. */
const answerKevin = async (hand: Hand): Promise<void> => {
  await hand.wait(25_000);
  whisper('honest');
  const button = await hand.until(() => document.querySelector('[data-autofocus]'), 2000);
  await hand.wait(2500);
  if (button) await hand.click(button);
  useMessagesStore.setState({ messages: [] });
  await hand.leave();
};

/** Son père s'assoit, prend la souris, et ouvre ce qu'il veut. */
export const FatherVisit: React.FC<{ report: Report }> = ({ report }) => {
  const { t } = useTranslation('kevin');
  const { outcome } = report;
  const isPlaying = outcome === 'honest';
  const cursorRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<() => void>(() => undefined);
  const leaveRef = useRef<HTMLButtonElement>(null);
  const endRef = useRef<AbortController>(new AbortController());
  const [stage, setStage] = useState<Stage>('looking');
  const [line, setLine] = useState('');
  const [mustCloseTab, setMustCloseTab] = useState(false);
  const isOwnLit = useComputers().some(({ id, state }) => id === 'bureau' && state === 'open');
  /** Il tient encore la souris. */
  const isHis = stage === 'looking' || isPlaying;

  useEffect(() => {
    const walk = new AbortController();
    const end = new AbortController();
    endRef.current = end;
    skipRef.current = () => walk.abort();
    const run = async () => {
      const cursor = cursorRef.current!;
      const hand = createHand(cursor, walk.signal);
      const say: Say = async (key, values = {}) => {
        const text = t(`scene.${key}`, { ...values, interpolation: { escapeValue: false } });
        setLine(text);
        await hand.wait(readingMs(text));
      };
      try {
        await lookAround(report, hand, say);
        await say(outcome);
        if (isPlaying) await say('play');
        await hand.leave();
      } catch (error) {
        if (!walk.signal.aborted) console.error('La visite a tourné court', error);
      }
      if (end.signal.aborted) return;
      setLine('');
      setStage('verdict');
      // Il a fini plus tôt que prévu : la lettre part maintenant, si elle n'est pas déjà en route.
      if (readVisit().letters.some(({ kind }) => kind === 'report')) finish(report, Date.now());
      if (!isPlaying) return;
      const player = createHand(cursor, end.signal);
      await Promise.all([play(player), answerKevin(player)]).catch((error: unknown) => {
        if (!end.signal.aborted) console.error('La partie a tourné court', error);
      });
    };
    void run();
    return () => {
      end.abort();
      walk.abort();
    };
  }, [report, outcome, isPlaying, t]);

  useEffect(() => {
    if (!isHis) return;
    const giveBack = takeOver('[data-visit]');
    document.documentElement.dataset.visitor = '';
    return () => {
      giveBack();
      delete document.documentElement.dataset.visitor;
    };
  }, [isHis]);
  useEffect(() => {
    if (stage === 'verdict') leaveRef.current?.focus();
  }, [stage]);

  const leave = useCallback(async () => {
    // Les touches enfoncées par son père retiendraient la page.
    endRef.current.abort();
    await Promise.resolve();
    if (await goHome(isOwnLit)) setMustCloseTab(true);
  }, [isOwnLit]);
  const stay = () => {
    setStage('after');
    // Appelé par son père, Kévin sait déjà ce qu'il en pense.
    if (!isPlaying && outcome !== 'caught') whisper('after');
  };

  return (
    <div className={styles.visit} data-visit="">
      <div ref={cursorRef} className={styles.cursor} hidden={!isHis} aria-hidden="true">
        <svg width="13" height="21" viewBox="0 0 13 21"><path d="M.5.8v16l3.700-3.600 2.600 6.300 2.800-1.200-2.600-6.100h5z" fill="#fff" stroke="#000" /></svg>
      </div>
      {stage === 'looking' && (
        <div className={styles.speech}>
          <p aria-live="polite">
            <b>{t('scene.who')}</b>
            {line}
          </p>
          <button type="button" onClick={() => skipRef.current()}>{t('scene.skip')}</button>
        </div>
      )}
      {(stage === 'verdict' || mustCloseTab) && (
        <div className={styles.card} role="dialog" aria-label={t(`end.${outcome}.title`)}>
          <h2>{t(`end.${outcome}.title`)}</h2>
          <p role={mustCloseTab ? 'alert' : undefined}>{t(mustCloseTab ? 'tower.closeTab' : `end.${outcome}.text`)}</p>
          {!mustCloseTab && (
            <div>
              <button ref={leaveRef} type="button" onClick={() => void leave()}>{t('end.leave')}</button>
              <button type="button" onClick={stay}>{t('end.stay')}</button>
            </div>
          )}
        </div>
      )}
      {stage === 'after' && !mustCloseTab && <button type="button" className={styles.leave} onClick={() => void leave()}>{t('end.leave')}</button>}
    </div>
  );
};

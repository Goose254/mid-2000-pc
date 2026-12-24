import React, { useEffect, useRef, useState } from 'react';
import i18n from 'i18next';
import { useTranslation } from 'react-i18next';
import styles from './demo.module.scss';

import { tried } from '@/common/tips/triedStore';
import { keepAwake } from '@/common/utils/useIdle';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import type { DemoSetting } from '../settings';
import type { Words } from './script';
import { Show } from './show';

/** Hauteur de l'image pour chaque taille de la boîte de réglages. */
const LIMITS: Record<DemoSetting['size'], number> = { screen: Infinity, xga: 768, vga: 480, cga: 200 };
const BAR = 24;
/** Un geste montre la souris et le bouton « Quitter » pendant ce temps. */
const SHOWN_MS = 2500;
/** La minute d'essai part juste après la première image : elle finit sur le « NON », qui tombe à la soixantième seconde. */
const TRIAL_LAG_MS = 1000;

interface ScreenProps {
  setting: DemoSetting;
  /** Absent en plein écran : elle prend alors tout, clavier compris. */
  windowId?: string;
  onBegin: () => void;
  onEnd: () => void;
  /** Pas de carte 3D. */
  onFail: () => void;
}

/** L'écran de la Démo : une barre pendant les calculs, puis le spectacle. */
export const Screen: React.FC<ScreenProps> = ({ setting, windowId, onBegin, onEnd, onFail }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'demo' });
  const [progress, setProgress] = useState<number | null>(0);
  const [isPointed, setIsPointed] = useState(false);
  const hostRef = useRef<HTMLDivElement>(null);
  const showRef = useRef<Show | null>(null);
  const latest = useRef({ onBegin, onEnd, onFail });
  latest.current = { onBegin, onEnd, onFail };

  useEffect(() => {
    const host = hostRef.current!;
    // Une toile neuve à chaque fois : une carte 3D quittée ne se rouvre pas sur la même.
    const canvas = document.createElement('canvas');
    canvas.className = setting.size === 'cga' ? styles.blocky : '';
    host.prepend(canvas);
    let begun: ReturnType<typeof setTimeout> | undefined;
    const words = { ...(i18n.t('Shareware:demo', { returnObjects: true }) as Words & { no: string }) };
    const show = new Show(canvas, words, { limit: LIMITS[setting.size], hasMusic: setting.hasMusic, loops: setting.loops }, {
      onProgress: setProgress,
      onScene: (scene) => {
        if (scene === 'gas') begun ??= setTimeout(() => latest.current.onBegin(), TRIAL_LAG_MS);
        if (scene === 'potato') tried('demo-gratin');
        if (scene === 'dish') tried('demo-recette');
      },
      onEnd: () => latest.current.onEnd(),
    });
    showRef.current = show;
    const fit = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      show.resize(host.clientWidth * ratio, host.clientHeight * ratio);
    };
    const observer = new ResizeObserver(fit);
    let isGone = false;
    // Une carte qui refuse un effet ne vaut pas mieux que pas de carte.
    const opened = show.open(words.no.length).catch((error: unknown) => {
      console.warn(error);
      return false;
    });
    void opened.then((hasCard) => {
      if (isGone) return;
      if (!hasCard) {
        latest.current.onFail();
        return;
      }
      setProgress(null);
      fit();
      observer.observe(host);
      void show.play();
    });
    const awake = setInterval(keepAwake, 20_000);
    return () => {
      isGone = true;
      clearTimeout(begun);
      clearInterval(awake);
      observer.disconnect();
      show.stop();
      canvas.remove();
    };
  }, [setting]);

  const throwCheese = () => {
    tried('demo-fromage');
    showRef.current?.cheese();
  };
  const throwRef = useRef(throwCheese);
  throwRef.current = throwCheese;
  useWindowKeys(windowId ?? '', { F: throwCheese }, windowId !== undefined);
  useEffect(() => {
    if (windowId !== undefined) return;
    const press = (event: KeyboardEvent) => {
      if (event.key === 'Escape') latest.current.onEnd();
      else if (event.key.toLowerCase() === 'f' && !event.ctrlKey && !event.metaKey && !event.altKey) throwRef.current();
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    document.addEventListener('keydown', press, true);
    return () => document.removeEventListener('keydown', press, true);
  }, [windowId]);

  useEffect(() => {
    if (!isPointed) return;
    const timer = setTimeout(() => setIsPointed(false), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [isPointed]);

  const steps = t('loading', { returnObjects: true }) as string[];
  const done = Math.round((progress ?? 1) * BAR);
  return (
    <div ref={hostRef} className={`${styles.screen} ${windowId ? '' : styles.full} ${isPointed || windowId ? '' : styles.still}`} onPointerMove={() => setIsPointed(true)} onPointerDown={() => setIsPointed(true)}>
      {progress !== null && (
        <div className={styles.loading} role="progressbar" aria-valuenow={Math.round(progress * 100)}>
          <span>{steps[Math.min(steps.length - 1, Math.floor(progress * steps.length))]}</span>
          <span aria-hidden="true">{'█'.repeat(done) + '░'.repeat(BAR - done)}</span>
        </div>
      )}
      {!windowId && isPointed && (
        <button type="button" className={styles.exit} onClick={onEnd}>
          {t('exit')}
        </button>
      )}
    </div>
  );
};

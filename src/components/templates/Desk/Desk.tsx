import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Desk.module.scss';

import { mediumName } from '@/apps/Drives/mediumName';
import { DriveLetter, DRIVE_OF, mediumIn, useFsStore } from '@/common/fs';
import { enterStage } from '@/common/machine';
import { playDriveNoise } from '@/common/sound/driveNoise';
import { tried } from '@/common/tips/triedStore';
import { Tower } from '@/josette/components/Tower';
import { readVisit } from '@/josette/visit';
import { lightAt } from './light';
import { centerOf, filmOf, patchOf, photoOf, placeOf, RATIO, Spot, TALL, TRAY_OF, TRAYS, View } from './scene';

/** Au-delà, la photo ne viendra plus : l'ancien écran prend sa place. */
const PATIENCE = 8000;
/** Le film a ce temps pour arriver ; sans lui, la photo recule toute seule. */
const FILM_PATIENCE = 2500;
/** Le nom du bouton de mise en marche s'affiche si l'on hésite. */
const HINT_DELAY = 5000;
/** On voit le disque dans son tiroir avant qu'il ne se referme. */
const TRAY_PAUSE = 1100;
/** Le temps de voir les voyants s'allumer. */
const LIGHTS_PAUSE = 450;

type Phase = 'loading' | 'arriving' | 'sitting' | 'leaving';

const isCalm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Attend `event`, ou `limit` ms. */
const settles = (target: EventTarget, event: string, limit: number): Promise<boolean> =>
  new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), limit);
    const end = (isDone: boolean) => () => {
      clearTimeout(timer);
      resolve(isDone);
    };
    target.addEventListener(event, end(true), { once: true });
    target.addEventListener('error', end(false), { once: true });
  });

/** Lance un film jusqu'au bout ; `false` s'il n'a pas pu partir. */
const playFilm = async (film: HTMLVideoElement | null, onStart: () => void): Promise<boolean> => {
  if (!film || film.error) return false;
  if (film.readyState < HTMLMediaElement.HAVE_FUTURE_DATA && !(await settles(film, 'canplay', FILM_PATIENCE))) return false;
  try {
    const ended = settles(film, 'ended', 6000);
    await film.play();
    onStart();
    await ended;
    return true;
  } catch {
    return false;
  }
};

interface DeskProps {
  onPowerOn: () => void;
  /** La photo n'arrive pas. */
  onFail: () => void;
}

/**
 * Le bureau de la chambre, quand l'ordinateur est éteint : l'écran noir, la
 * tour, les disques. Tout ce que propose la façade s'y fait en vrai.
 */
export const Desk: React.FC<DeskProps> = ({ onPowerOn, onFail }) => {
  const { t } = useTranslation(['Desk', 'PcFront', 'common']);
  const media = useFsStore((state) => state.media);
  const { insertMedium, ejectDrive } = useFsStore.getState();
  // La lumière ne change pas sous les yeux : elle est celle de l'arrivée.
  const [light] = useState(() => lightAt(new Date()));
  const [isTall, setIsTall] = useState(() => window.matchMedia(TALL).matches);
  const [isHersHere] = useState(() => readVisit().isHere);
  const [phase, setPhase] = useState<Phase>('loading');
  const [isClose, setIsClose] = useState(false);
  const [drive, setDrive] = useState<DriveLetter | null>(null);
  const [isTrayOpen, setIsTrayOpen] = useState(false);
  const [isLit, setIsLit] = useState(false);
  const [film, setFilm] = useState<'in' | 'out' | null>(null);
  const [named, setNamed] = useState<Spot | null>(null);
  const scene = useRef<HTMLDivElement>(null);
  const filmOut = useRef<HTMLVideoElement>(null);
  const filmIn = useRef<HTMLVideoElement>(null);
  const isGone = useRef(false);
  const closing = useRef(0);

  const room: View = isTall ? 'tall' : 'room';
  const looseDisc = media.find(({ id }) => id === 'cd-music');
  const looseFloppy = media.find(({ id }) => id === 'floppy-homework');
  const isDiscTaken = !looseDisc || looseDisc.isInserted;
  const isFloppyTaken = !looseFloppy || looseFloppy.isInserted;
  const [wasTidy] = useState(!isDiscTaken && !isFloppyTaken);
  /** Les films montrent le CD et la disquette sur le bureau. */
  const hasFilms = !isTall && !isCalm();

  useEffect(() => {
    const query = window.matchMedia(TALL);
    const update = () => setIsTall(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  /** Sans film : la photo s'approche de l'écran, ou s'en éloigne. */
  const zoom = useCallback(async (way: 'in' | 'out') => {
    const box = scene.current;
    if (!box || isCalm()) return;
    const near = { transform: 'scale(4.2)', opacity: 0 };
    const far = { transform: 'none', opacity: 1 };
    const options = { duration: way === 'in' ? 1500 : 2000, easing: way === 'in' ? 'cubic-bezier(0.6, 0, 0.7, 0.5)' : 'cubic-bezier(0.2, 0.6, 0.2, 1)', fill: 'forwards' as const };
    const run = box.animate(way === 'in' ? [far, { ...near, opacity: 1, offset: 0.75, transform: 'scale(3)' }, near] : [near, { opacity: 1, offset: 0.35 }, far], options);
    await run.finished.catch(() => undefined);
    if (way === 'out') run.cancel();
  }, []);

  // On s'éloigne de l'écran, une fois la photo là.
  useEffect(() => {
    let isOver = false;
    const giveUp = () => {
      if (isOver) return;
      isOver = true;
      onFail();
    };
    const patience = setTimeout(giveUp, PATIENCE);
    const photo = new Image();
    photo.src = photoOf(light, room);
    const arrive = async () => {
      await photo.decode();
      clearTimeout(patience);
      if (isOver) return;
      const isFilmed = hasFilms && wasTidy && (await playFilm(filmOut.current, () => {
        setFilm('out');
        setPhase('arriving');
      }));
      if (isOver) return;
      if (!isFilmed) {
        setPhase('arriving');
        await zoom('out');
      }
      if (isOver) return;
      setFilm(null);
      setPhase('sitting');
      tried('reculer-chaise');
    };
    arrive().catch(giveUp);
    return () => {
      isOver = true;
      clearTimeout(patience);
    };
    // Une seule arrivée par visite.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    isGone.current = false;
    return () => {
      isGone.current = true;
      clearTimeout(closing.current);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'sitting') return undefined;
    const timer = setTimeout(() => setNamed((current) => current ?? 'power'), HINT_DELAY);
    return () => clearTimeout(timer);
  }, [phase]);

  const openDrive = (letter: DriveLetter | null) => {
    clearTimeout(closing.current);
    setNamed(null);
    if (letter) setIsClose(true);
    if (letter === 'D:' && !isTrayOpen) playDriveNoise('floppyOut');
    if (letter !== 'D:' && isTrayOpen) playDriveNoise('button');
    setIsTrayOpen(letter === 'D:');
    setDrive(letter);
  };
  const leanBack = () => {
    openDrive(null);
    setIsClose(false);
  };

  // Le bouton qu'on vient de toucher a pu disparaître, et le focus avec lui : on écoute la page.
  useEffect(() => {
    if (!isClose || phase !== 'sitting') return undefined;
    const onKeyDown = ({ key }: KeyboardEvent) => {
      if (key !== 'Escape') return;
      if (drive) openDrive(null);
      else leanBack();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const change = (id: string, isInserted: boolean, letter: DriveLetter) => {
    if (isInserted) ejectDrive(letter);
    else insertMedium(id);
    playDriveNoise(letter === 'A:' && isInserted ? 'floppyOut' : 'button');
    if (letter === 'D:') tried('cd-trombone');
    clearTimeout(closing.current);
    closing.current = window.setTimeout(() => openDrive(null), TRAY_PAUSE);
  };

  const powerOn = async () => {
    if (phase !== 'sitting') return;
    playDriveNoise('button');
    setPhase('leaving');
    setNamed(null);
    clearTimeout(closing.current);
    setDrive(null);
    setIsTrayOpen(false);
    setIsClose(false);
    setIsLit(true);
    // Le ventilateur part avec les voyants, sans attendre l'image.
    enterStage('bios');
    // On voit les voyants s'allumer, et l'on s'éloigne de la tour, avant de plonger.
    await new Promise((resolve) => setTimeout(resolve, isClose ? 700 : LIGHTS_PAUSE));
    if (isGone.current) return;
    const isFilmed = hasFilms && !isDiscTaken && !isFloppyTaken && (await playFilm(filmIn.current, () => setFilm('in')));
    if (isGone.current) return;
    if (!isFilmed) await zoom('in');
    if (!isGone.current) onPowerOn();
  };

  const patch = (view: View, name: string, isShown: boolean) => {
    const piece = patchOf(light, view, name);
    return piece && <img key={name} src={piece.src} style={piece.style} alt="" className={styles.patch} data-shown={isShown || undefined} draggable={false} />;
  };
  const spot = (view: View, name: Spot, label: string, onClick: () => void, isExpanded?: boolean) => {
    const place = placeOf(view, name);
    return place && (
      <button key={name} type="button" className={styles.spot} style={place} data-spot={name} data-named={named === name || undefined} aria-label={label} aria-expanded={isExpanded} onClick={onClick}>
        <span aria-hidden="true">{label}</span>
      </button>
    );
  };
  const sized = (view: View): React.CSSProperties => ({ '--ratio': RATIO[view] } as React.CSSProperties);

  const isSitting = phase === 'sitting';
  const restart = t('common:session.poweroff.restart');
  const inserted = mediumIn(media, 'D:');
  const shownTray = inserted && TRAY_OF[inserted.kind];
  return (
    <section
      className={styles.desk}
      data-desk=""
      data-phase={phase}
      data-close={isClose || undefined}
      aria-label={t('title')}
    >
      <div ref={scene} className={styles.scene} data-view={room} style={{ ...sized(room), transformOrigin: centerOf(room, 'tube') }}>
        <img src={photoOf(light, room)} alt="" className={styles.photo} draggable={false} />
        {isHersHere && patch(room, 'hers', true)}
        {patch(room, 'noDisc', isDiscTaken)}
        {patch(room, 'noFloppy', isFloppyTaken)}
        {patch(room, 'lit', isLit)}
        {hasFilms && wasTidy && phase !== 'sitting' && phase !== 'leaving' && (
          <video ref={filmOut} src={filmOf(light, 'out', isHersHere)} className={styles.film} data-shown={film === 'out' || undefined} muted playsInline preload="auto" />
        )}
        {hasFilms && (isSitting || phase === 'leaving') && (
          <video ref={filmIn} src={filmOf(light, 'in', isHersHere)} className={styles.film} data-shown={film === 'in' || undefined} muted playsInline preload="auto" />
        )}
        {isSitting && !isClose && (
          <>
            {spot(room, 'tower', t('tower'), () => setIsClose(true))}
            {!isTall && !isDiscTaken && spot(room, 'looseDisc', mediumName(looseDisc), () => openDrive('D:'))}
            {!isTall && !isFloppyTaken && spot(room, 'looseFloppy', mediumName(looseFloppy), () => openDrive('A:'))}
            {spot(room, 'disc', t('PcFront:discDrive'), () => openDrive('D:'))}
            {spot(room, 'floppy', t('PcFront:floppyDrive'), () => openDrive('A:'))}
            {spot(room, 'note', t('note'), () => setNamed(named === 'note' ? null : 'note'))}
            {isHersHere && <Tower spot={{ className: styles.spot, style: placeOf(room, 'hers') ?? {} }} />}
            {spot(room, 'power', restart, () => void powerOn())}
          </>
        )}
      </div>
      {(isSitting || phase === 'leaving') && (
        <div className={styles.scene} data-view="tower" data-shown={isClose || undefined} style={sized('tower')}>
          <img src={photoOf(light, 'tower')} alt="" className={styles.photo} draggable={false} onClick={() => drive && openDrive(null)} />
          {isHersHere && patch('tower', 'hers', true)}
          {patch('tower', 'floppyIn', mediumIn(media, 'A:') !== null)}
          {patch('tower', 'trayEmpty', isTrayOpen)}
          {isClose && TRAYS.map((name) => patch('tower', name, isTrayOpen && name === shownTray))}
          {isSitting && isClose && (
            <>
              {spot('tower', 'disc', t('PcFront:discDrive'), () => openDrive(drive === 'D:' ? null : 'D:'), drive === 'D:')}
              {spot('tower', 'floppy', t('PcFront:floppyDrive'), () => openDrive(drive === 'A:' ? null : 'A:'), drive === 'A:')}
              {spot('tower', 'power', restart, () => void powerOn())}
            </>
          )}
        </div>
      )}
      {isSitting && drive && (
        <div className={styles.panel} role="group" aria-label={t(drive === 'D:' ? 'discs' : 'floppies')}>
          <h2>{t(drive === 'D:' ? 'discs' : 'floppies')}</h2>
          <ul>
            {media.filter(({ kind }) => DRIVE_OF[kind] === drive).map((medium) => (
              <li key={medium.id}>
                <button
                  type="button"
                  aria-pressed={medium.isInserted}
                  aria-label={medium.isInserted ? t('PcFront:eject', { name: mediumName(medium) }) : undefined}
                  onClick={() => change(medium.id, medium.isInserted, drive)}
                >
                  {mediumName(medium)}
                  {medium.isInserted && <small>{t('remove')}</small>}
                </button>
              </li>
            ))}
          </ul>
          <p>{t(drive === 'D:' ? 'clip' : 'spring')} {t('boot')}</p>
        </div>
      )}
      {isSitting && isClose && <button type="button" className={styles.back} onClick={leanBack}>{t('back')}</button>}
    </section>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './pixel.module.scss';

import { hearFrom } from '@/apps/Messenger/messengerStore';
import { useShellStore } from '@/common/stores/shellStore';
import { useStartMenuStore } from '@/common/stores/startMenuStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { systemDate } from '@/common/utils/systemClock';
import { getWorkArea, WorkArea } from '@/common/utils/workArea';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { space } from '../apesanteur/space';
import { sharewareOf } from '../catalog';
import { useSharewareStore } from '../settings';
import { Tracker } from '../tracker';
import { Ball, RADIUS } from './ball';
import { Cat, poseOf, World } from './cat';
import { groundsOf, ledgesOf } from './ledges';
import { PixelMenu } from './PixelMenu';
import { isMute, takeOrder, usePixelStore } from './pixelStore';
import { CELL, FEET, SHEET, SHEET_SIZE, spotOf } from './poses';
import { meow, startPurring, stopPurring } from './sounds';

/** En l'air : devant tout, sauf le plein écran. */
const FRONT = 12000;
/** Kévin cherche sa chatte au bout de ce temps-là. */
const MISSED_AFTER = 75;
/** Largeur de la gamelle. */
const BOWL = 36;
/** On la porte par la peau du cou. */
const NECK = 40;
/** Du bout des pattes à son milieu, et sa silhouette quand elle flotte. */
const MIDDLE = 22;
const CURLED = { halfWidth: 27, halfHeight: 21 };

const place = (element: HTMLElement | null, x: number, y: number, z: number, extra = ''): void => {
  if (!element) return;
  element.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)${extra}`;
  element.style.zIndex = String(z);
};

/** La barre des tâches la porte ; quand il n'y en a plus, c'est le bas de l'écran. */
const floorArea = (): WorkArea => {
  const area = getWorkArea();
  return useShellStore.getState().isRunning ? area : { ...area, height: window.innerHeight };
};

/** La chatte, sa pelote et son bol, par-dessus le Bureau. */
export const Scene: React.FC<{ onQuit: () => void }> = ({ onQuit }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'pixel' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [isAbout, setIsAbout] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);
  const spriteRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const bowlRef = useRef<HTMLDivElement>(null);
  const airRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{ cat: Cat; ball: Ball | null; bowl: { x: number } | null; pointer: Tracker; isCarried: boolean } | null>(null);
  sceneRef.current ??= { cat: new Cat(getWorkArea().width * (0.35 + Math.random() * 0.3)), ball: null, bowl: null, pointer: new Tracker(), isCarried: false };

  useEffect(() => {
    const scene = sceneRef.current!;
    const { cat, pointer } = scene;
    let frame = 0;
    let before = performance.now();
    let age = 0;
    let hasGreeted = false;
    let isDrifting = false;
    tried('pixel-adopter');

    const follow = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    };
    window.addEventListener('pointermove', follow, { capture: true, passive: true });

    /** Un cœur, un « z » ou un « miaou », qui monte et s'efface. */
    const float = (kind: 'heart' | 'snore' | 'meow', text: string) => {
      const mark = document.createElement('span');
      mark.className = `${styles.float} ${styles[kind]}`;
      mark.textContent = text;
      mark.style.left = `${Math.round(cat.x + (kind === 'heart' ? Math.random() * 34 - 17 : 16) * (kind === 'snore' ? -1 : 1))}px`;
      mark.style.top = `${Math.round(cat.y - (kind === 'snore' ? 24 : 58))}px`;
      mark.style.zIndex = String(Math.min(FRONT, cat.z) + 1);
      mark.addEventListener('animationend', () => mark.remove());
      airRef.current?.append(mark);
    };

    const obey = (world: World) => {
      const order = takeOrder();
      if (!order) return;
      if (order === 'call') cat.call(pointer.x, pointer.y, world);
      else if (order === 'ball') {
        const isLeft = Math.random() < 0.5;
        scene.ball = new Ball(isLeft ? 20 : world.width - 20, world.height * 0.25, (isLeft ? 1 : -1) * (260 + Math.random() * 320), -260);
        if (cat.isAsleep) cat.setAsleep(false);
      } else if (order === 'bowl') {
        scene.bowl = { x: Math.max(60, Math.min(world.width - 180, cat.x + (Math.random() < 0.5 ? -1 : 1) * (160 + Math.random() * 220))) };
        if (cat.isAsleep) cat.setAsleep(false);
      } else cat.setAsleep(order === 'sleep');
    };

    /** Avec Apesanteur, elle flotte comme le reste, les pattes pendantes ; rend son inclinaison. */
    const drift = (): number => {
      const { world } = space;
      // Dès que quelque chose l'attire vers le bas, elle retombe sur ses pattes.
      if (!world || world.gravity > 0) {
        if (isDrifting && !scene.isCarried) cat.release(0, 0);
        if (isDrifting) world?.remove('pixel');
        isDrifting = false;
        return 0;
      }
      const body = world.get('pixel') ?? Object.assign(world.add('pixel', 'box', cat.x, cat.y - MIDDLE, CURLED.halfWidth, CURLED.halfHeight), { vy: -34, vx: cat.facing * 26, spin: cat.facing * 0.7 });
      if (!isDrifting) {
        isDrifting = true;
        if (!scene.isCarried) cat.grab(cat.x, cat.y);
        cat.events.push('meow');
        tried('apesanteur-pixel');
      }
      body.isHeld = scene.isCarried;
      if (scene.isCarried) Object.assign(body, { x: cat.x, y: cat.y - MIDDLE, vx: pointer.vx, vy: pointer.vy });
      else cat.drag(body.x, body.y + MIDDLE);
      return body.angle;
    };

    const loop = (now: number) => {
      const step = Math.min(0.05, Math.max(0.001, (now - before) / 1000));
      before = now;
      age += step;
      pointer.update(step);
      const area = floorArea();
      // Les fenêtres qui flottent, ou d'un autre bureau, ne la portent plus.
      const windows = space.world ? [] : useWindowsStore.getState().windows.filter(({ isElsewhere }) => !isElsewhere);
      const isMenuOpen = useStartMenuStore.getState().isStartMenuVisible;
      const ledges = ledgesOf(windows, area, isMenuOpen);
      scene.ball?.update(step, ledges, area.width);
      if (scene.ball && scene.ball.age > 50) scene.ball = null;
      const hour = systemDate().getHours();
      const world: World = {
        ...area,
        ledges,
        grounds: groundsOf(windows, area, isMenuOpen),
        pointer,
        toy: scene.ball && !scene.ball.isBoring && !scene.ball.isHeld ? scene.ball : null,
        bowl: scene.bowl,
        isNight: hour >= 22 || hour < 7,
      };
      const tilt = drift();
      obey(world);
      // À peine arrivée, elle vient voir qui tient la souris.
      if (!hasGreeted && age > 2 && cat.ledge) {
        hasGreeted = true;
        if (pointer.x >= 0) cat.call(pointer.x, pointer.y, world);
      }
      cat.update(step, world);

      for (const event of cat.events.splice(0)) {
        if (event === 'heart') float('heart', '\u2665');
        else if (event === 'snore') float('snore', 'z');
        else if (event === 'meow') {
          float('meow', t('meow'));
          if (!isMute()) meow(0.92 + Math.random() * 0.2);
        } else if (event === 'bat') {
          scene.ball?.bat(cat.facing);
          tried('pixel-pelote');
        } else if (event === 'eaten') {
          scene.bowl = null;
          tried('pixel-gamelle');
        }
      }
      if (cat.action === 'purr' && !isMute()) startPurring();
      else stopPurring();
      if (usePixelStore.getState().isAsleep !== cat.isKeptAsleep) usePixelStore.setState({ isAsleep: cat.isKeptAsleep });

      const { x, y } = spotOf(poseOf(cat));
      const { sunk } = cat;
      place(catRef.current, cat.x - CELL / 2, cat.y - FEET + sunk, Math.min(FRONT, cat.z), tilt === 0 ? '' : ` rotate(${tilt}rad)`);
      if (spriteRef.current) {
        spriteRef.current.style.backgroundPosition = `${-x}px ${-y}px`;
        spriteRef.current.style.transform = `scaleX(${cat.facing})`;
        // Derrière le bord de la fenêtre, on ne voit que ce qui dépasse.
        spriteRef.current.style.clipPath = cat.action === 'peek' ? `inset(0 0 ${CELL - FEET - 4 + sunk}px 0)` : '';
      }
      const { ball, bowl } = scene;
      if (ballRef.current) ballRef.current.hidden = !ball;
      if (ball) place(ballRef.current, ball.x - RADIUS, ball.y - RADIUS, FRONT, ` rotate(${ball.angle}rad)`);
      if (bowlRef.current) bowlRef.current.hidden = !bowl;
      if (bowl) place(bowlRef.current, bowl.x - BOWL / 2, area.height - 15, world.grounds[world.grounds.length - 1].z);

      if (age > MISSED_AFTER && !useSharewareStore.getState().settings.isPixelMissed) {
        useSharewareStore.getState().change({ isPixelMissed: true });
        hearFrom('kevin', 'pixel');
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', follow, { capture: true });
      stopPurring();
    };
  }, [t]);

  /** Prendre, porter, lancer ; un simple clic la fait répondre. */
  const hold = (event: React.PointerEvent<HTMLElement>, what: 'cat' | 'ball') => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const scene = sceneRef.current!;
    const { cat, ball, pointer } = scene;
    const { currentTarget: element, pointerId } = event;
    const from = { x: event.clientX, y: event.clientY };
    let isCarried = false;
    element.setPointerCapture(pointerId);
    const move = ({ clientX: x, clientY: y }: PointerEvent) => {
      if (!isCarried && Math.hypot(x - from.x, y - from.y) < 4) return;
      if (what === 'cat') {
        if (isCarried) cat.drag(x, y + NECK);
        else {
          cat.grab(x, y + NECK);
          tried('pixel-porter');
        }
        scene.isCarried = true;
      } else if (ball) Object.assign(ball, { isHeld: true, x, y });
      isCarried = true;
    };
    const release = () => {
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', release);
      element.removeEventListener('pointercancel', release);
      scene.isCarried = false;
      if (what === 'ball') ball?.throw(pointer.vx, pointer.vy);
      // En apesanteur, elle part sur son élan.
      else if (isCarried && !(space.world && space.world.gravity <= 0)) cat.release(pointer.vx, pointer.vy);
      else cat.poke();
    };
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', release);
    element.addEventListener('pointercancel', release);
  };

  return (
    <div className={styles.scene} data-not-copied="">
      <div ref={catRef} className={styles.cat} data-pixel="">
        <div ref={spriteRef} className={styles.sprite} style={{ backgroundImage: `url(${SHEET})`, backgroundSize: SHEET_SIZE }} />
        <div
          className={styles.body}
          data-popup=""
          role="img"
          aria-label={t('tray')}
          onPointerDown={(event) => hold(event, 'cat')}
          onPointerMove={() => sceneRef.current?.cat.pet()}
          onContextMenu={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setMenu({ x: event.clientX, y: event.clientY });
          }}
        />
      </div>
      {/* Devant elle : on voit la gamelle pendant qu'elle mange. */}
      <div ref={bowlRef} className={styles.bowl} hidden />
      <div ref={ballRef} className={styles.ball} data-popup="" hidden onPointerDown={(event) => hold(event, 'ball')} />
      <div ref={airRef} aria-hidden="true" />
      {menu && (
        <ContextMenu {...menu} onClose={() => setMenu(null)}>
          <PixelMenu onAbout={() => setIsAbout(true)} onQuit={onQuit} />
        </ContextMenu>
      )}
      {isAbout && <MessageBox title={t('about')} icon="info" message={t('aboutText', { version: sharewareOf('pixel').version })} confirmLabel={tDialog('ok')} onConfirm={() => setIsAbout(false)} />}
    </div>
  );
};

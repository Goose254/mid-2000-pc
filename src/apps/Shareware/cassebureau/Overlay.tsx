import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './casse.module.scss';

import { tried } from '@/common/tips/triedStore';
import { drawingOf } from './drawings';
import { drawInnards, Find } from './innards';
import { Toolbox } from './Toolbox';
import { Damage, PAINTS, ToolId, TOOLS, Wreck } from './wreck';

/** Le point d'un outil qui touche l'écran, dans son dessin. */
const HOT = 40;
const MOST_PIXELS = 8e6;
const REST = 'translate(6px, -16px) rotate(26deg)';

/** L'écran à casser, par-dessus tout, barre des tâches comprise. Windows continue de tourner dessous. */
export const Overlay: React.FC<{ onQuit: (damage: Damage | null) => void }> = ({ onQuit }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'cassebureau' });
  const [tool, setTool] = useState<ToolId>('hammer');
  const [isBoxOut, setIsBoxOut] = useState(true);
  const [isHeld, setIsHeld] = useState(false);
  const [finds, setFinds] = useState<Find[]>([]);
  /** Change quand l'écran change de taille : la vitre est remplacée. */
  const [size, setSize] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  const stageRef = useRef<HTMLDivElement>(null);
  const marksRef = useRef<HTMLCanvasElement>(null);
  const holesRef = useRef<HTMLCanvasElement>(null);
  const actionRef = useRef<HTMLCanvasElement>(null);
  const debrisRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const swingRef = useRef<HTMLDivElement>(null);
  const wreckRef = useRef<Wreck | null>(null);

  useEffect(() => {
    let frame = 0;
    let isGone = false;
    const { width, height } = size;
    // Trois toiles de la taille de l'écran : sur un très grand, elles perdent un peu en finesse.
    const ratio = Math.min(2, window.devicePixelRatio || 1, Math.max(1, Math.sqrt(MOST_PIXELS / (width * height))));
    void drawInnards(width, height, ratio, 1 + Math.floor(Math.random() * 1e6)).then(({ canvas, finds: hidden }) => {
      if (isGone) return;
      const wreck = new Wreck({
        marks: marksRef.current!,
        holes: holesRef.current!,
        action: actionRef.current!,
        debris: debrisRef.current!,
        innards: canvas,
        finds: hidden,
        width,
        height,
        ratio,
        onFind: (find) => {
          setFinds((list) => [...list, find]);
          tried('casse-objets');
        },
        onPaint: (color) => stageRef.current?.style.setProperty('--paint', color),
        onStrike: () => swingRef.current?.animate([{ transform: 'translate(0, 0) rotate(-9deg)' }, { transform: REST }], { duration: 190, easing: 'ease-out' }),
      });
      wreckRef.current = wreck;
      let before = performance.now();
      const loop = (now: number) => {
        wreck.frame(Math.min(0.05, Math.max(0.001, (now - before) / 1000)));
        before = now;
        frame = requestAnimationFrame(loop);
      };
      frame = requestAnimationFrame(loop);
    });
    return () => {
      isGone = true;
      cancelAnimationFrame(frame);
      wreckRef.current?.dispose();
      wreckRef.current = null;
      setFinds([]);
    };
  }, [size]);

  useEffect(() => {
    const resize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const quit = useCallback(() => {
    const wreck = wreckRef.current;
    onQuit(wreck && !wreck.isIntact ? wreck.damage : null);
  }, [onQuit]);

  const pick = useCallback((next: ToolId) => {
    wreckRef.current?.up();
    if (wreckRef.current) wreckRef.current.tool = next;
    setTool(next);
  }, []);

  useEffect(() => {
    // Le clavier ne doit pas écrire dans la fenêtre qu'on est en train de scier.
    stageRef.current?.focus({ preventScroll: true });
    const press = (event: KeyboardEvent) => {
      const digit = /^(?:Digit|Numpad)([1-6])$/.exec(event.code);
      if (event.key === 'Escape') quit();
      else if (event.code === 'Space') setIsBoxOut((isOut) => !isOut);
      else if (digit) pick(TOOLS[Number(digit[1]) - 1]);
      else return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener('keydown', press, true);
    return () => window.removeEventListener('keydown', press, true);
  }, [quit, pick]);

  const follow = ({ clientX, clientY }: { clientX: number; clientY: number }) => {
    if (cursorRef.current) cursorRef.current.style.transform = `translate(${clientX - HOT}px, ${clientY - HOT}px)`;
  };

  return (
    <div
      ref={stageRef}
      className={`${styles.stage} ${isHeld ? styles.held : ''}`}
      style={{ '--paint': PAINTS[0] } as React.CSSProperties}
      tabIndex={-1}
      data-popup=""
      data-not-copied=""
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        pick(TOOLS[(TOOLS.indexOf(tool) + 1) % TOOLS.length]);
      }}
      onWheel={({ deltaY }) => pick(TOOLS[(TOOLS.indexOf(tool) + (deltaY > 0 ? 1 : TOOLS.length - 1)) % TOOLS.length])}
      onPointerDown={(event) => {
        event.stopPropagation();
        if (event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.focus({ preventScroll: true });
        follow(event);
        setIsHeld(true);
        wreckRef.current?.down({ x: event.clientX, y: event.clientY });
      }}
      onPointerMove={(event) => {
        follow(event);
        // Entre deux images, la souris a pu passer par plusieurs points.
        const steps = event.nativeEvent.getCoalescedEvents?.() ?? [];
        (steps.length ? steps : [event]).forEach(({ clientX: x, clientY: y }) => wreckRef.current?.move({ x, y }));
      }}
      onPointerUp={() => {
        setIsHeld(false);
        wreckRef.current?.up();
      }}
      onPointerCancel={() => {
        setIsHeld(false);
        wreckRef.current?.up();
      }}
    >
      <canvas ref={marksRef} />
      <canvas ref={holesRef} className={styles.holes} />
      <div ref={debrisRef} className={styles.debris} aria-hidden="true" />
      <canvas ref={actionRef} />
      {finds.map(({ id, x, y }) => (
        <div key={id} className={`${styles.find} ${y < 150 ? styles.below : ''}`} style={{ left: Math.max(130, Math.min(size.width - 130, x)), top: y }} role="status">
          <b>{t(`finds.${id}.name`)}</b>
          {t(`finds.${id}.story`)}
        </div>
      ))}
      <div ref={cursorRef} className={`${styles.cursor} ${styles[tool]}`}>
        <div ref={swingRef} style={tool === 'hammer' ? { transform: REST } : undefined} dangerouslySetInnerHTML={drawingOf(tool)} />
      </div>
      {isBoxOut && (
        <Toolbox
          tool={tool}
          found={finds.length}
          onPick={pick}
          onQuit={quit}
          onClean={() => wreckRef.current?.clean()}
        />
      )}
    </div>
  );
};

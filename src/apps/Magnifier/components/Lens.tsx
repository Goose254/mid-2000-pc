import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import styles from './magnifier.module.scss';

import { resizeGeometry, ResizePole } from '@/common/utils/windowGeometry';
import { getWorkArea } from '@/common/utils/workArea';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { PopupMenu } from '@/components/molecules/PopupMenu/PopupMenu';
import { caretRect } from '../caret';
import { clampThickness, Dock, dockAt, focusPoint, lensRect, MIN_FLOATING, Point, viewOrigin } from '../geometry';
import { PageMirror } from '../mirror';
import { Pointer, pointerOf } from '../pointer';
import { useMagnifierSettings } from '../settings';

/** Hauteur de la petite barre de titre de la Loupe flottante. */
const CAPTION = 19;
const BORDER = 4;

/** Bord qui change l'épaisseur d'une bande ancrée. */
const INNER_POLE: Record<Exclude<Dock, 'none'>, ResizePole> = { top: 's', bottom: 'n', left: 'e', right: 'w' };
const POLES: ResizePole[] = ['n', 'e', 's', 'w', 'ne', 'nw', 'se', 'sw'];

/** Dans l'ombre : la Loupe bouge sans cesse, et la page ne doit pas s'en apercevoir. */
const FRAME_STYLE = `
  :host { position: absolute; inset: 0; overflow: hidden; background: #000; }
  :host([data-inverted]) { filter: invert(1); }
  iframe { position: absolute; left: 0; top: 0; border: 0; transform-origin: 0 0; pointer-events: none; }
  img, i { position: absolute; left: 0; top: 0; transform-origin: 0 0; image-rendering: pixelated; pointer-events: none; }
  i { width: 1px; background: #000; animation: blink 1.060s steps(1) infinite; }
  @keyframes blink { 50% { opacity: 0; } }
  [hidden] { display: none; }
`;

/** Ce que montre la Loupe. Tout y est fait à la main : elle suit la souris sans passer par React. */
const useLensView = (viewRef: React.RefObject<HTMLDivElement | null>, lensRef: React.RefObject<HTMLDivElement | null>): void => {
  useEffect(() => {
    const view = viewRef.current!;
    const lens = lensRef.current!;
    const shadow = view.shadowRoot ?? view.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = FRAME_STYLE;
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.inert = true;
    // Un document vide serait lu dans l'ancien mode de compatibilité.
    frame.srcdoc = '<!doctype html><title></title>';
    const caret = document.createElement('i');
    const arrow = document.createElement('img');
    arrow.alt = '';
    caret.hidden = arrow.hidden = true;

    let mirror: PageMirror | null = null;
    let focus: Point = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    let mouse: Point = focus;
    let pointer: Pointer | null = null;
    let caretBox = caretRect(document);
    let hovered: Element | null = null;
    let isTyping = false;
    let request = 0;
    const options = () => useMagnifierSettings.getState().settings;
    const lensSize = () => ({ width: view.clientWidth, height: view.clientHeight });
    const screen = () => ({ width: window.innerWidth, height: window.innerHeight });
    const origin = () => viewOrigin(focus, options().level, lensSize(), screen());

    const draw = () => {
      request = 0;
      const { level } = options();
      const { x, y } = origin();
      const at = (left: number, top: number) => `translate(${(left - x) * level}px, ${(top - y) * level}px) scale(${level})`;
      frame.style.transform = at(0, 0);
      arrow.hidden = pointer === null;
      if (pointer) arrow.style.transform = at(mouse.x - pointer.hot[0], mouse.y - pointer.hot[1]);
      caret.hidden = caretBox === null;
      if (caretBox) {
        caret.style.transform = at(caretBox.x, caretBox.y);
        caret.style.height = `${caretBox.height}px`;
      }
    };
    const redraw = () => {
      request ||= requestAnimationFrame(draw);
    };

    const showPointer = (target: Element) => {
      if (target === hovered) return;
      hovered = target;
      void pointerOf(getComputedStyle(target).cursor).then((next) => {
        if (hovered !== target) return;
        pointer = next;
        if (next && arrow.src !== next.url) arrow.src = next.url;
        redraw();
      });
    };

    /** Clavier : le curseur de texte s'il y en a un, sinon le contrôle choisi. */
    const followKeyboard = () => {
      if (!mirror) return;
      caretBox = caretRect(mirror.document);
      redraw();
      if (!isTyping) return;
      const { level, followsText, followsKeyboard } = options();
      if (caretBox) {
        if (followsText) focus = { x: caretBox.x, y: caretBox.y + caretBox.height / 2 };
        return;
      }
      const active = document.activeElement;
      const target = document.getElementById(active?.getAttribute('aria-activedescendant') ?? '') ?? active;
      if (!followsKeyboard || !target || target === document.body || lens.contains(target)) return;
      focus = focusPoint(target.getBoundingClientRect(), level, lensSize());
    };

    const start = () => {
      const { width, height } = screen();
      Object.assign(frame.style, { width: `${width}px`, height: `${height}px` });
      mirror?.dispose();
      mirror = new PageMirror(frame, lens, () => {
        const { level } = options();
        const { width: shownWidth, height: shownHeight } = lensSize();
        return { ...origin(), width: shownWidth / level, height: shownHeight / level };
      });
      followKeyboard();
    };

    const handleMove = (event: PointerEvent) => {
      if (event.target instanceof Node && lens.contains(event.target)) return;
      isTyping = false;
      mouse = { x: event.clientX, y: event.clientY };
      if (options().followsMouse) focus = mouse;
      const [target] = event.composedPath();
      if (target instanceof Element) showPointer(target);
      redraw();
    };
    // Le focus et le curseur ne bougent qu'après la touche.
    const handleKey = () => {
      isTyping = true;
      requestAnimationFrame(followKeyboard);
    };
    const handleText = () => requestAnimationFrame(followKeyboard);

    const listeners = new AbortController();
    const listen = { capture: true, passive: true, signal: listeners.signal };
    frame.addEventListener('load', start, listen);
    window.addEventListener('pointermove', handleMove, listen);
    window.addEventListener('keydown', handleKey, listen);
    for (const type of ['selectionchange', 'focusin', 'focusout', 'input']) document.addEventListener(type, handleText, listen);
    window.addEventListener('resize', start, listen);
    const resized = new ResizeObserver(redraw);
    resized.observe(view);
    const unsubscribe = useMagnifierSettings.subscribe(redraw);
    shadow.replaceChildren(style, frame, caret, arrow);

    return () => {
      cancelAnimationFrame(request);
      listeners.abort();
      resized.disconnect();
      unsubscribe();
      mirror?.dispose();
      shadow.replaceChildren();
    };
  }, [viewRef, lensRef]);
};

interface LensProps {
  onOptions: () => void;
  onQuit: () => void;
}

/** La Loupe : une bande contre un bord de l'écran, ou une petite fenêtre que l'on promène. */
export const Lens: React.FC<LensProps> = ({ onOptions, onQuit }) => {
  const { t } = useTranslation('Magnifier');
  const { settings, change } = useMagnifierSettings();
  const lensRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<Point | null>(null);
  const [area, setArea] = useState(getWorkArea);
  useLensView(viewRef, lensRef);

  useLayoutEffect(() => {
    const update = () => setArea(getWorkArea());
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const { dock, floating, isInverted } = settings;
  const isFloating = dock === 'none';
  const rect = lensRect(settings, area);

  /** Suit la souris jusqu'à ce que le bouton soit relâché. */
  const track = (event: React.PointerEvent, move: (at: PointerEvent, dx: number, dy: number) => void) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const { clientX, clientY } = event;
    const listeners = new AbortController();
    window.addEventListener('pointermove', (next) => move(next, next.clientX - clientX, next.clientY - clientY), { signal: listeners.signal });
    for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, () => listeners.abort(), { signal: listeners.signal });
  };

  const drag = (event: React.PointerEvent) =>
    track(event, (next, dx, dy) => {
      // Un clic tremblant ne décroche pas la bande.
      if (Math.hypot(dx, dy) < 5) return;
      const at = { x: next.clientX, y: next.clientY };
      // Décrochée, elle garde la souris sous elle.
      const from = isFloating ? rect : { ...floating, x: event.clientX - floating.width / 2, y: event.clientY - CAPTION / 2 };
      change({ dock: dockAt(at, area, 16), floating: { ...floating, x: Math.round(from.x + dx), y: Math.round(from.y + dy) } });
    });

  const resize = (event: React.PointerEvent, pole: ResizePole) =>
    track(event, (_, dx, dy) => {
      const next = resizeGeometry(rect, pole, dx, dy, isFloating ? MIN_FLOATING : { width: 0, height: 0 });
      if (isFloating) change({ floating: next });
      else change({ thickness: clampThickness(dock === 'top' || dock === 'bottom' ? next.height : next.width, dock, area) });
    });

  return createPortal(
    <div
      ref={lensRef}
      data-popup=""
      data-dock={dock}
      className={styles.lens}
      style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
      title={t(isFloating ? 'dockHint' : 'floatHint')}
      role="region"
      aria-label={t('lens')}
      // Toucher la Loupe ne prend pas la main à la fenêtre active.
      onMouseDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onPointerDown={drag}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        setMenu({ x: event.clientX, y: event.clientY });
      }}
    >
      {isFloating && <div className={styles.caption}>{t('lens')}</div>}
      <div className={styles.view} style={{ inset: `${isFloating ? BORDER + CAPTION : BORDER}px ${BORDER}px ${BORDER}px` }}>
        <div ref={viewRef} aria-hidden="true" data-inverted={isInverted ? '' : undefined} />
      </div>
      {(isFloating ? POLES : [INNER_POLE[dock]]).map((pole) => (
        <i key={pole} data-pole={pole} onPointerDown={(event) => resize(event, pole)} />
      ))}
      {menu && (
        <PopupMenu anchor={{ left: menu.x, top: menu.y, bottom: menu.y }} onClose={() => setMenu(null)}>
          <FloatingMenu>
            <MenuItem label={t('options')} onClick={onOptions} />
            <MenuItem label={t('hide')} onClick={() => change({ isShown: false })} />
            <MenuItem label={t('exit')} onClick={onQuit} />
          </FloatingMenu>
        </PopupMenu>
      )}
    </div>,
    document.getElementById('root') ?? document.body
  );
};

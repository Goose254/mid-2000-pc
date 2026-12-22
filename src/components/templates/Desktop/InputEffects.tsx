import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './inputEffects.module.scss';

import { playSound, SOUND_EVENT } from '@/common/sound/playSound';
import { useAppsStore } from '@/common/stores/appsStore';
import { useInputStore } from '@/common/stores/inputStore';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { applyPointerScheme } from '@/styles/cursors';

const MODIFIERS = ['Shift', 'Control', 'Alt'];
const LOCKS = ['CapsLock', 'NumLock', 'ScrollLock'];
/** Appuis sur Maj qui proposent les touches rémanentes, et temps pour les faire. */
const STICKY_PRESSES = 5;
const STICKY_WINDOW_MS = 3000;

/** Arrête un évènement avant qu'une application le voie. */
const swallow = (event: Event) => {
  event.preventDefault();
  event.stopImmediatePropagation();
};

const isScrollable = (element: Element, delta: number): boolean => {
  if (element.scrollHeight <= element.clientHeight || !/auto|scroll/.test(getComputedStyle(element).overflowY)) return false;
  return delta > 0 ? element.scrollTop + element.clientHeight < element.scrollHeight - 1 : element.scrollTop > 0;
};

/** Rejoue une touche avec les modificateurs retenus : raccourci d'une application, ou caractère tapé. */
const replayKey = (event: KeyboardEvent, held: Set<string>): void => {
  const isShifted = held.has('Shift');
  const key = isShifted && event.key.length === 1 ? event.key.toUpperCase() : event.key;
  const replay = new KeyboardEvent('keydown', {
    key,
    code: event.code,
    shiftKey: isShifted,
    ctrlKey: held.has('Control'),
    altKey: held.has('Alt'),
    bubbles: true,
    cancelable: true,
  });
  const isFree = (event.target as Element).dispatchEvent(replay);
  if (isFree && key.length === 1 && !replay.ctrlKey && !replay.altKey) document.execCommand('insertText', false, key);
};

/**
 * Applique « Souris », « Clavier » et « Options d'accessibilité » à toute la session.
 * Le double-clic et la répétition viennent du vrai ordinateur : on ne peut que les rendre plus stricts.
 */
export const InputEffects: React.FC = () => {
  const { settings, change } = useInputStore();
  const { t } = useTranslation('common', { keyPrefix: 'stickyKeys' });
  const { t: tCommon } = useTranslation();
  const [asksSticky, setAsksSticky] = useState(false);
  const [locator, setLocator] = useState<{ x: number; y: number; id: number } | null>(null);
  const trail = useRef<HTMLDivElement>(null);
  const latest = useRef(settings);
  latest.current = settings;

  useEffect(() => applyPointerScheme(settings.pointerScheme), [settings.pointerScheme]);

  useEffect(() => {
    const { dataset, style } = document.documentElement;
    if (settings.highContrast) dataset.highContrast = '';
    else delete dataset.highContrast;
    if (settings.caretBlinkMs === null) delete dataset.caretBlink;
    else {
      dataset.caretBlink = settings.caretBlinkMs === 0 ? 'none' : '';
      style.setProperty('--caret-blink', `${settings.caretBlinkMs}ms`);
    }
  }, [settings.highContrast, settings.caretBlinkMs]);

  useEffect(() => {
    let lastClick = 0;
    let previousClick = 0;
    let pressedAt = 0;
    let repeatedAt = 0;
    let shiftPresses: number[] = [];
    let isLoneControl = false;
    const pointer = { x: 0, y: 0 };
    const held = new Set<string>();

    const handleClick = (event: MouseEvent) => {
      previousClick = lastClick;
      lastClick = event.timeStamp;
    };
    const handleDoubleClick = (event: MouseEvent) => {
      if (event.timeStamp !== 0 && lastClick - previousClick > latest.current.doubleClickMs) swallow(event);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!event.isTrusted) return;
      const input = latest.current;
      isLoneControl = event.key === 'Control';
      if (event.repeat) {
        const isEarly = event.timeStamp - pressedAt < input.repeatDelay || event.timeStamp - repeatedAt < input.repeatInterval - 4;
        if (input.filterKeys || isEarly) swallow(event);
        else repeatedAt = event.timeStamp;
        return;
      }
      pressedAt = event.timeStamp;
      if (input.hideWhileTyping && event.key.length === 1 && (event.target as Element).matches('input, textarea, [contenteditable]')) {
        document.documentElement.dataset.typing = '';
      }
      if (input.toggleKeys && LOCKS.includes(event.key)) playSound('ding');

      shiftPresses = event.key === 'Shift' ? [...shiftPresses.filter((time) => event.timeStamp - time < STICKY_WINDOW_MS), event.timeStamp] : [];
      if (shiftPresses.length === STICKY_PRESSES && input.stickyKeysShortcut) {
        shiftPresses = [];
        playSound('exclamation');
        if (input.stickyKeys) useInputStore.getState().change({ stickyKeys: false });
        else setAsksSticky(true);
        return;
      }
      if (!input.stickyKeys) return;
      if (MODIFIERS.includes(event.key)) {
        if (held.has(event.key)) held.delete(event.key);
        else held.add(event.key);
      } else if (held.size > 0 && !event.ctrlKey && !event.altKey && !event.shiftKey) {
        swallow(event);
        replayKey(event, held);
        held.clear();
      } else held.clear();
    };

    let locatorId = 0;
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Control' && isLoneControl && latest.current.showLocation) setLocator({ ...pointer, id: ++locatorId });
    };

    const handleMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      delete document.documentElement.dataset.typing;
      const layer = trail.current;
      if (!layer || latest.current.pointerTrails === 0 || event.pointerType === 'touch') return;
      const ghost = document.createElement('div');
      ghost.className = styles.ghost;
      ghost.style.left = `${event.clientX}px`;
      ghost.style.top = `${event.clientY}px`;
      layer.append(ghost);
      while (layer.childElementCount > latest.current.pointerTrails) layer.firstElementChild?.remove();
      window.setTimeout(() => ghost.remove(), 60 * latest.current.pointerTrails);
    };

    const handleWheel = (event: WheelEvent) => {
      const { wheelLines } = latest.current;
      if (wheelLines === 3 || event.ctrlKey || event.deltaY === 0) return;
      let element: Element | null = event.target as Element;
      while (element && !isScrollable(element, event.deltaY)) element = element.parentElement;
      if (!element) return;
      event.preventDefault();
      element.scrollBy({ top: (event.deltaY * wheelLines) / 3 });
    };

    const handleSound = () => {
      if (!latest.current.soundSentry) return;
      document.querySelector('[data-desktop]')?.animate([{ filter: 'invert(1)' }, { filter: 'none' }], { duration: 160, easing: 'step-end' });
    };

    window.addEventListener('click', handleClick, true);
    window.addEventListener('dblclick', handleDoubleClick, true);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener(SOUND_EVENT, handleSound);
    return () => {
      window.removeEventListener('click', handleClick, true);
      window.removeEventListener('dblclick', handleDoubleClick, true);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener(SOUND_EVENT, handleSound);
      const { dataset } = document.documentElement;
      delete dataset.highContrast;
      delete dataset.caretBlink;
      delete dataset.typing;
    };
  }, []);

  return (
    <>
      <div ref={trail} />
      {locator && (
        <div key={locator.id} onAnimationEnd={(event) => event.target === event.currentTarget.lastChild && setLocator(null)}>
          <div className={styles.locator} style={{ left: locator.x, top: locator.y }} />
          <div className={styles.locator} style={{ left: locator.x, top: locator.y }} />
        </div>
      )}
      {asksSticky && (
        <MessageBox
          title={t('title')}
          icon="info"
          message={t('message')}
          confirmLabel={tCommon('dialog.ok')}
          onConfirm={() => {
            change({ stickyKeys: true });
            setAsksSticky(false);
          }}
          denyLabel={t('settings')}
          onDeny={() => {
            setAsksSticky(false);
            void useAppsStore.getState().launchApp('access.cpl');
          }}
          cancelLabel={tCommon('dialog.cancel')}
          onCancel={() => setAsksSticky(false)}
        />
      )}
    </>
  );
};

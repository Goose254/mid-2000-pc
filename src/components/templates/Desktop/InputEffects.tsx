import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './inputEffects.module.scss';

import { playSound, SOUND_EVENT } from '@/common/sound/playSound';
import { useAppsStore } from '@/common/stores/appsStore';
import { InputSettings, useInputStore } from '@/common/stores/inputStore';
import { tried } from '@/common/tips/triedStore';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { applyPointerScheme } from '@/styles/cursors';

const MODIFIERS = ['Shift', 'Control', 'Alt'];
const LOCKS = ['CapsLock', 'NumLock', 'ScrollLock'];
/** Appuis sur Maj qui proposent les touches rémanentes, et temps pour les faire. */
const STICKY_PRESSES = 5;
const STICKY_WINDOW_MS = 3000;

type ShortcutFeature = 'stickyKeys' | 'filterKeys' | 'toggleKeys';

/** Touches à tenir pour proposer une option, et leur durée. */
const HOLD_SHORTCUTS: { code: string; feature: ShortcutFeature; ms: number }[] = [
  { code: 'ShiftRight', feature: 'filterKeys', ms: 8000 },
  { code: 'NumLock', feature: 'toggleKeys', ms: 5000 },
];
const FEATURES: Partial<InputSettings> = { stickyKeys: false, filterKeys: false, toggleKeys: false, soundSentry: false, highContrast: false };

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
  const { t } = useTranslation('common', { keyPrefix: 'accessibility' });
  const { t: tCommon } = useTranslation();
  const [asked, setAsked] = useState<ShortcutFeature | null>(null);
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
    let heldAt = 0;
    let heldKey = '';
    let lastInput = performance.now();
    let lockedAt = 0;
    let isLocked = false;
    const pointer = { x: 0, y: 0 };
    const held = new Set<string>();

    const handleClick = (event: MouseEvent) => {
      previousClick = lastClick;
      lastClick = event.timeStamp;
    };
    const handleDoubleClick = (event: MouseEvent) => {
      if (event.timeStamp !== 0 && lastClick - previousClick > latest.current.doubleClickMs) swallow(event);
    };

    /** Le raccourci d'une option l'arrête, la propose, ou l'active sans rien demander. */
    const toggleFeature = (feature: ShortcutFeature) => {
      if (feature === 'stickyKeys') tried('touches-remanentes');
      const input = latest.current;
      if (input.soundsOnShortcut) playSound('exclamation');
      if (input[feature] || !input.warnsOnShortcut) useInputStore.getState().change({ [feature]: !input[feature] });
      else setAsked(feature);
    };

    /** « Verrouillage du clic » : le bouton tenu est relâché pour l'utilisateur, pas pour les programmes. */
    const handlePress = (event: PointerEvent) => {
      lastInput = event.timeStamp;
      if (isLocked) swallow(event);
      else lockedAt = event.timeStamp;
    };
    const handleRelease = (event: Event) => {
      const input = latest.current;
      if (!event.isTrusted || !input.clickLock) return;
      if (event.type === 'pointerup') {
        if (isLocked) isLocked = false;
        else isLocked = event.timeStamp - lockedAt >= input.clickLockMs;
      }
      if (isLocked) swallow(event);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!event.isTrusted) return;
      const input = latest.current;
      lastInput = event.timeStamp;
      if (event.code !== heldKey) {
        heldKey = event.code;
        heldAt = event.timeStamp;
      } else if (event.repeat) {
        const shortcut = HOLD_SHORTCUTS.find(({ code }) => code === event.code);
        if (shortcut && input[`${shortcut.feature}Shortcut`] && event.timeStamp - heldAt > shortcut.ms) {
          heldAt = Infinity;
          toggleFeature(shortcut.feature);
        }
      }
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
        toggleFeature('stickyKeys');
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
      heldKey = '';
      if (event.key === 'Control' && isLoneControl && latest.current.showLocation) setLocator({ ...pointer, id: ++locatorId });
    };

    const handleMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      delete document.documentElement.dataset.typing;
      lastInput = event.timeStamp;
      const layer = trail.current;
      if (!layer || latest.current.pointerTrails === 0 || event.pointerType === 'touch') return;
      const ghost = document.createElement('div');
      ghost.className = styles.ghost;
      ghost.style.left = `${event.clientX}px`;
      ghost.style.top = `${event.clientY}px`;
      layer.append(ghost);
      tried('traces-de-souris');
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
      tried('sentinelle-sonore');
      document.querySelector('[data-desktop]')?.animate([{ filter: 'invert(1)' }, { filter: 'none' }], { duration: 160, easing: 'step-end' });
    };

    const idleTimer = window.setInterval(() => {
      const { resetMinutes } = latest.current;
      const isOn = (Object.keys(FEATURES) as (keyof InputSettings)[]).some((key) => latest.current[key]);
      if (resetMinutes > 0 && isOn && performance.now() - lastInput > resetMinutes * 60_000) useInputStore.getState().change(FEATURES);
    }, 10_000);

    window.addEventListener('pointerdown', handlePress, true);
    window.addEventListener('pointerup', handleRelease, true);
    window.addEventListener('mouseup', handleRelease, true);
    window.addEventListener('click', handleRelease, true);
    window.addEventListener('click', handleClick, true);
    window.addEventListener('dblclick', handleDoubleClick, true);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener(SOUND_EVENT, handleSound);
    return () => {
      window.clearInterval(idleTimer);
      window.removeEventListener('pointerdown', handlePress, true);
      window.removeEventListener('pointerup', handleRelease, true);
      window.removeEventListener('mouseup', handleRelease, true);
      window.removeEventListener('click', handleRelease, true);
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
      {asked && (
        <MessageBox
          title={t(`${asked}.title`)}
          icon="info"
          message={t(`${asked}.message`)}
          confirmLabel={tCommon('dialog.ok')}
          onConfirm={() => {
            change({ [asked]: true });
            setAsked(null);
          }}
          denyLabel={t('settings')}
          onDeny={() => {
            setAsked(null);
            void useAppsStore.getState().launchApp('access.cpl');
          }}
          cancelLabel={tCommon('dialog.cancel')}
          onCancel={() => setAsked(null)}
        />
      )}
    </>
  );
};

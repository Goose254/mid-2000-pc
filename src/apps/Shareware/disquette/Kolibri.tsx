import React, { useEffect, useRef, useState } from 'react';
import styles from './kolibri.module.scss';

import { formatNumber, linkAfter } from '@/apps/HomePage/engine/numbers';
import { DriveLetter, isKolibriDisk, mediumIn, useFsStore } from '@/common/fs';
import { playDriveNoise, playHeadSteps } from '@/common/sound/driveNoise';
import { tried } from '@/common/tips/triedStore';
import { KeyHandler, TextScreen } from '@/components/templates/TextScreen/TextScreen';
import { TextGrid } from '@/components/templates/TextScreen/textGrid';
import i18n from 'i18next';
import { sharewareOf } from '../catalog';
import { hasLicence } from '../licences';
import { sharewareText } from '../texts';
import { Keyboard } from './keyboard';
import { Session } from './session';

const TRIAL_MS = 60_000;
const MARGIN = 4;
const WIDTH = 72;

const text = (key: string, values?: Record<string, string>): string => sharewareText(`disquette.${key}`, values);

type Phase =
  /** Les fichiers arrivent, puis le BIOS cherche : écran noir. */
  | 'loading'
  | 'running'
  /** La minute d'essai est passée. */
  | 'over'
  /** Les fichiers ne sont pas venus, ou la disquette est partie. */
  | 'failed';

const FLOPPY: DriveLetter = 'A:';
const inserted = () => mediumIn(useFsStore.getState().media, FLOPPY);

interface KolibriProps {
  onRestart: () => void;
  onPowerOff: () => void;
}

/** Le PC quand il démarre sur la disquette de Julien : un autre système, pour de vrai, à la place de Windows. */
export const Kolibri: React.FC<KolibriProps> = ({ onRestart, onPowerOff }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<Session | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [attempt, setAttempt] = useState(0);
  const trial = useRef(0);
  const leave = useRef({ onRestart, onPowerOff });
  leave.current = { onRestart, onPowerOff };

  const startTrial = () => {
    window.clearTimeout(trial.current);
    if (hasLicence('disquette')) return;
    trial.current = window.setTimeout(() => {
      sessionRef.current?.machine.pause();
      setPhase('over');
      tried('essai-une-minute');
    }, TRIAL_MS);
  };

  useEffect(() => {
    let hasDesktop = false;
    playDriveNoise('floppy');
    const session = new Session(containerRef.current!, {
      onScreen: (kind) => {
        setPhase('running');
        if (kind !== 'desktop' || hasDesktop) return;
        hasDesktop = true;
        tried('disquette-julien');
        startTrial();
      },
      onReboot: () => leave.current.onRestart(),
      onPowerOff: () => leave.current.onPowerOff(),
      onSeek: playHeadSteps,
    });
    sessionRef.current = session;
    session.start().catch(() => setPhase('failed'));
    const end = () => session.end();
    window.addEventListener('pagehide', end);
    return () => {
      window.removeEventListener('pagehide', end);
      window.clearTimeout(trial.current);
      session.end();
    };
  }, [attempt]);

  // Le clavier est à lui, sauf ce qui commande la page elle-même.
  useEffect(() => {
    if (phase !== 'running') return;
    const keyboard = new Keyboard((code) => sessionRef.current?.machine.key(code));
    const isOurs = (event: KeyboardEvent) => event.metaKey || (event.target instanceof Element && event.target.closest('[data-pc-front]') !== null);
    const press = (event: KeyboardEvent) => {
      if (!isOurs(event) && keyboard.press(event)) event.preventDefault();
    };
    const release = (event: KeyboardEvent) => keyboard.release(event);
    const releaseAll = () => keyboard.releaseAll();
    window.addEventListener('keydown', press);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', releaseAll);
    return () => {
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', releaseAll);
      keyboard.releaseAll();
    };
  }, [phase]);

  const point = ({ clientX, clientY, currentTarget }: React.PointerEvent) => {
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    sessionRef.current?.machine.point((clientX - left) / width, (clientY - top) / height);
  };
  const click = (event: React.PointerEvent, isDown: boolean) => {
    point(event);
    sessionRef.current?.machine.click(event.button, isDown);
  };

  const again = () => {
    sessionRef.current?.machine.resume();
    setPhase('running');
    startTrial();
  };
  const quit = () => {
    sessionRef.current?.end();
    if (inserted()) useFsStore.getState().ejectDrive(FLOPPY);
    playDriveNoise('floppyOut');
    onRestart();
  };
  const handleKey: KeyHandler = (key) => {
    if (phase === 'over' && key === 'Enter') again();
    else if (phase === 'over' && key === 'Escape') quit();
    else if (phase === 'failed') {
      const medium = inserted();
      // Une autre disquette, ou aucune : c'est au BIOS de chercher de nouveau.
      if (!medium || !isKolibriDisk(medium)) {
        onRestart();
        return true;
      }
      setPhase('loading');
      setAttempt((count) => count + 1);
    } else return false;
    return true;
  };

  const grid = new TextGrid();
  if (phase === 'loading' && !hasLicence('disquette')) grid.write(0, 0, text('trial'));
  if (phase === 'failed') grid.write(0, 0, text('failed'));
  if (phase === 'over') {
    const price = formatNumber(sharewareOf('disquette').price, i18n.language);
    let y = grid.write(MARGIN, 3, text('over'), WIDTH, 'white') + 1;
    y = grid.write(MARGIN, y, text('overText'), WIDTH) + 1;
    grid.put(MARGIN, y, text('again'), 'inverse', 'Enter');
    grid.put(MARGIN, y + 2, text('quit'), 'inverse', 'Escape');
    grid.write(MARGIN, y + 5, text('price', { price: price + linkAfter(price, i18n.language) }), WIDTH);
  }

  return (
    <>
      <div className={styles.room} data-running={phase === 'running' ? '' : undefined}>
        <div
          ref={containerRef}
          className={styles.monitor}
          role="application"
          aria-label={text('screen')}
          onPointerMove={point}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            click(event, true);
          }}
          onPointerUp={(event) => click(event, false)}
          onPointerCancel={(event) => click(event, false)}
          onContextMenu={(event) => event.preventDefault()}
          onWheel={({ deltaY }) => sessionRef.current?.machine.wheel(deltaY > 0 ? -1 : 1)}
        />
      </div>
      {phase !== 'running' && (
        <TextScreen grid={grid} label={text('screen')} onKey={handleKey} caret={phase === 'loading' ? [0, hasLicence('disquette') ? 0 : 2] : undefined} clickKey={phase === 'failed' ? 'Enter' : undefined} />
      )}
    </>
  );
};

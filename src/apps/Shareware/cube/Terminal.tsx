import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './cube.module.scss';

import { useAppsStore } from '@/common/stores/appsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { systemDate } from '@/common/utils/systemClock';
import { getAppIdFromPid } from '@/common/utils/windowId';
import type { Cube } from './cube';
import { answer, TRAIN } from './shell';

const PROMPT = 'root66@cube:~$';
/** Largeur que traverse le train, en caractères. */
const RAILS = 78;

interface Line {
  isTyped?: boolean;
  text: string;
}

/** Terminal ouvert sur le bureau 4 ; root66 y a déjà tapé deux lignes. */
export const Terminal: React.FC<{ windowId: string; cube: Cube; onExit: () => void }> = ({ windowId, cube, onExit }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'cube.shell' });
  const [lines, setLines] = useState<Line[]>(() => {
    const world = { programs: [], now: systemDate(), minutes: 0, goTo: () => {}, spin: () => {} };
    return [{ text: t('hello') }, ...['ls', 'cat TODO'].flatMap((typed) => [{ text: typed, isTyped: true }, { text: (answer(typed, world) as { text: string }).text }])];
  });
  const [typed, setTyped] = useState('');
  const [train, setTrain] = useState<number | null>(null);
  const past = useRef<string[]>([]);
  const at = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [lines, train]);
  const isPassing = train !== null;
  const isActive = useWindowsStore((state) => state.windows.find(({ id }) => id === windowId)?.isActive);
  useEffect(() => {
    if (!isPassing) return;
    const timer = setInterval(() => setTrain((x) => (x === null || x < -TRAIN[3].length ? null : x - 1)), 45);
    return () => clearInterval(timer);
  }, [isPassing]);
  useEffect(() => {
    if (isActive && !isPassing) inputRef.current?.focus({ preventScroll: true });
  }, [isActive, isPassing]);

  const run = () => {
    if (typed.trim()) past.current.push(typed);
    at.current = past.current.length;
    const reply = answer(typed, {
      programs: useAppsStore.getState().instances.map(({ pid }) => getAppIdFromPid(pid)),
      now: systemDate(),
      minutes: Math.round(performance.now() / 60_000),
      goTo: (desk) => cube.goTo(desk),
      spin: () => cube.spin(),
    });
    if (typed.trim()) tried('cube-linux');
    setTyped('');
    const echo = { text: typed, isTyped: true };
    if (!('does' in reply)) setLines((all) => [...all, echo, ...(reply.text ? [{ text: reply.text }] : [])]);
    else if (reply.does === 'exit') onExit();
    else if (reply.does === 'clear') setLines([]);
    else {
      setLines((all) => [...all, echo]);
      setTrain(RAILS);
    }
  };

  const recall = (by: number) => {
    at.current = Math.max(0, Math.min(past.current.length, at.current + by));
    setTyped(past.current[at.current] ?? '');
  };

  return (
    <div className={styles.terminal} onClick={() => !window.getSelection()?.toString() && inputRef.current?.focus()}>
      {lines.map(({ text, isTyped }, index) => (
        <div key={index}>
          {isTyped && <b>{PROMPT} </b>}
          {text}
        </div>
      ))}
      {train === null ? (
        <label>
          <b>{PROMPT}</b>
          <input
            ref={inputRef}
            value={typed}
            aria-label={t('input')}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            onChange={(event) => setTyped(event.target.value)}
            onKeyDown={(event) => {
              if (event.ctrlKey || event.altKey) return;
              if (event.key === 'Enter') run();
              else if (event.key === 'ArrowUp') recall(-1);
              else if (event.key === 'ArrowDown') recall(1);
              else return;
              event.preventDefault();
            }}
          />
        </label>
      ) : (
        <div style={{ whiteSpace: 'pre', overflow: 'hidden' }}>{TRAIN.map((row) => (train >= 0 ? ' '.repeat(train) + row : row.slice(-train)).slice(0, RAILS)).join('\n')}</div>
      )}
      <div ref={endRef} />
    </div>
  );
};

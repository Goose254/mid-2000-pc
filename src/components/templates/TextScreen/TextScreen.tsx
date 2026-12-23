import React, { useEffect, useRef } from 'react';
import styles from './TextScreen.module.scss';

import Display from '@/components/wrapper/Display';
import { TextGrid } from './textGrid';

const CHARACTER = { width: 9, height: 16 };
const MODIFIERS = ['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'Dead', 'Unidentified', 'Process'];

/** Gestionnaire de touches ; il rend faux pour une touche sans effet. */
export type KeyHandler = (key: string, event?: KeyboardEvent) => boolean | void;

/** Écoute le clavier de tout l'écran, sauf la façade du PC. */
export const useScreenKeys = (onKey: KeyHandler): void => {
  const latest = useRef(onKey);
  latest.current = onKey;
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || MODIFIERS.includes(event.key)) return;
      if (event.target instanceof Element && event.target.closest('[data-pc-front]')) return;
      if (latest.current(event.key, event) !== false) event.preventDefault();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
};

interface TextScreenProps {
  grid: TextGrid;
  label: string;
  onKey: KeyHandler;
  /** Curseur clignotant. */
  caret?: [x: number, y: number];
  /** Un clic n'importe où vaut cette touche. */
  clickKey?: string;
}

/** Écran en mode texte de 80 × 25 : amorçage, MS-DOS, installation, Console de récupération. */
export const TextScreen: React.FC<TextScreenProps> = ({ grid, label, onKey, caret, clickKey }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  useScreenKeys(onKey);

  /** Clavier d'un téléphone : il n'annonce pas ses touches, seulement le texte. */
  const handleInput = (event: React.FormEvent<HTMLInputElement>) => {
    const { data, inputType } = event.nativeEvent as InputEvent;
    if (data) [...data].forEach((char) => onKey(char));
    else if (inputType.startsWith('delete')) onKey('Backspace');
    event.currentTarget.value = ' ';
  };

  return (
    <Display width={720} height={540}>
      <div
        className={styles.screen}
        role="group"
        aria-label={label}
        data-text-screen=""
        onClick={() => {
          inputRef.current?.focus({ preventScroll: true });
          if (clickKey) onKey(clickKey);
        }}
      >
        {grid.rows().map((runs, y) => (
          <div key={y} className={styles.row}>
            {runs.map(({ text, style, key }, index) => (
              <span
                key={index}
                className={`${styles[style] ?? ''} ${key ? styles.clickable : ''}`}
                style={{ width: text.length * CHARACTER.width }}
                onClick={key ? (event) => {
                  event.stopPropagation();
                  onKey(key);
                } : undefined}
              >
                {text}
              </span>
            ))}
          </div>
        ))}
        {caret && <i className={styles.caret} style={{ left: caret[0] * CHARACTER.width, top: caret[1] * CHARACTER.height }} />}
        <input ref={inputRef} className={styles.input} defaultValue=" " aria-label={label} autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false} onInput={handleInput} />
      </div>
    </Display>
  );
};

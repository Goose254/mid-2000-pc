import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './tools.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { availableFonts } from '@/common/fonts';
import { tried } from '@/common/tips/triedStore';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';

const COLUMNS = 20;
/** Plages Unicode montrées, comme celles des polices de Windows. */
const RANGES = [
  [0x21, 0x7e], [0xa1, 0x17f], [0x192, 0x192], [0x2c6, 0x2dc], [0x384, 0x3ce], [0x401, 0x45f], [0x2013, 0x2044], [0x20ac, 0x20ac],
  [0x2116, 0x2122], [0x2153, 0x215e], [0x2190, 0x2195], [0x2202, 0x2265], [0x2500, 0x25e6], [0x263a, 0x266b],
];

const CHARACTERS = RANGES.flatMap(([first, last]) => Array.from({ length: last - first + 1 }, (_, index) => String.fromCodePoint(first + index))).filter(
  (character) => /[\p{L}\p{M}\p{N}\p{P}\p{S}]/u.test(character)
);

const codeOf = (character: string): string => (character.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0');

/** Table des caractères (`charmap.exe`). */
export const CharacterMapMainWindow: React.FC<SingleWindowProps> = () => {
  const { t } = useTranslation('SystemTools', { keyPrefix: 'charmap' });
  const fonts = useMemo(availableFonts, []);
  const [font, setFont] = useState(fonts.includes('Arial') ? 'Arial' : fonts[0]);
  const [index, setIndex] = useState(0);
  const [isMagnified, setIsMagnified] = useState(false);
  const [text, setText] = useState('');
  const gridRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLLabelElement>(null);
  const character = CHARACTERS[index];
  const cell = gridRef.current?.children[index] as HTMLElement | undefined;

  const move = (next: number) => {
    const target = Math.max(0, Math.min(CHARACTERS.length - 1, next));
    setIndex(target);
    const button = gridRef.current?.children[target] as HTMLElement | undefined;
    button?.focus();
    button?.scrollIntoView({ block: 'nearest' });
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLUMNS, ArrowDown: COLUMNS, PageUp: -COLUMNS * 10, PageDown: COLUMNS * 10 }[event.key];
    if (event.key === 'Enter') setText(text + character);
    else if (event.key === ' ') setIsMagnified(!isMagnified);
    else if (step !== undefined) move(index + step);
    else return;
    event.preventDefault();
  };

  const copy = () => {
    // Le presse-papiers peut être refusé : la sélection reste alors prête à copier.
    navigator.clipboard?.writeText(text).catch(() => undefined);
    if (/[♩-♬]/.test(text)) tried('caractere-musical');
    inputRef.current?.querySelector('input')?.select();
  };

  return (
    <div className={styles.window}>
      <div className={styles.body}>
        <label className={styles.row}>
          {t('font')}
          <Select value={font} onChange={({ target }) => setFont(target.value)}>
            {fonts.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </Select>
        </label>
        <div
          ref={gridRef}
          className={styles.characters}
          role="listbox"
          aria-label={t('characters')}
          style={{ fontFamily: `"${font}"` }}
          onKeyDown={handleKeyDown}
          onPointerUp={() => setIsMagnified(false)}
          onPointerLeave={() => setIsMagnified(false)}
        >
          {CHARACTERS.map((value, position) => (
            <button
              key={value}
              type="button"
              role="option"
              aria-selected={position === index}
              tabIndex={position === index ? 0 : -1}
              onPointerDown={() => {
                setIndex(position);
                setIsMagnified(true);
              }}
              onDoubleClick={() => setText(text + value)}
            >
              {value}
            </button>
          ))}
          {isMagnified && cell && (
            <div className={styles.magnified} style={{ left: Math.max(0, cell.offsetLeft - 11), top: Math.max(0, cell.offsetTop - 11) }}>
              {character}
            </div>
          )}
        </div>
        <label ref={inputRef} className={styles.row}>
          {t('toCopy')}
          <Input value={text} onChange={({ target }) => setText(target.value)} style={{ fontFamily: `"${font}"` }} />
          <Button onClick={() => setText(text + character)}>{t('select')}</Button>
          <Button disabled={text === ''} onClick={copy}>
            {t('copy')}
          </Button>
        </label>
      </div>
      <WindowStatusBar>
        <StatusBarItem>{t('status', { code: codeOf(character), character })}</StatusBarItem>
        <StatusBarItem>{t('keystroke', { code: String(character.codePointAt(0)).padStart(4, '0') })}</StatusBarItem>
      </WindowStatusBar>
    </div>
  );
};

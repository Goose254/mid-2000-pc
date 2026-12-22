import React, { useState } from 'react';
import styles from './tools.module.scss';

const COLUMNS = 8;
const hex = (value: number, digits: number) => value.toString(16).padStart(digits, '0');

interface HexEditorProps {
  bytes: number[];
  label: string;
  onChange: (bytes: number[]) => void;
}

/** Octets d'une valeur : adresse, hexadécimal et texte. On tape à droite de la barre, comme dans Regedit. */
export const HexEditor: React.FC<HexEditorProps> = ({ bytes, label, onChange }) => {
  const [caret, setCaret] = useState(0);
  // Premier des deux chiffres d'un octet déjà tapé.
  const [isHalf, setIsHalf] = useState(false);

  const move = (next: number) => {
    setCaret(Math.max(0, Math.min(bytes.length, next)));
    setIsHalf(false);
  };
  const typeDigit = (digit: number) => {
    if (isHalf) {
      onChange(bytes.map((byte, index) => (index === caret ? byte * 16 + digit : byte)));
      setCaret(caret + 1);
    } else {
      onChange([...bytes.slice(0, caret), digit, ...bytes.slice(caret)]);
    }
    setIsHalf(!isHalf);
  };
  const remove = (index: number) => {
    if (index < 0) return;
    onChange(bytes.filter((_, other) => other !== index));
    setCaret(Math.min(caret, index));
    setIsHalf(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.ctrlKey || event.altKey) return;
    const actions: Record<string, () => void> = {
      ArrowLeft: () => move(caret - 1),
      ArrowRight: () => move(caret + 1),
      ArrowUp: () => move(caret - COLUMNS),
      ArrowDown: () => move(caret + COLUMNS),
      Home: () => move(0),
      End: () => move(bytes.length),
      Backspace: () => remove(isHalf ? caret : caret - 1),
      Delete: () => remove(caret),
    };
    const action = actions[event.key] ?? (/^[0-9a-f]$/i.test(event.key) ? () => typeDigit(parseInt(event.key, 16)) : null);
    if (!action) return;
    event.preventDefault();
    action();
  };

  // Une ligne de plus pour le curseur, quand la dernière est pleine.
  const rows = Math.floor(bytes.length / COLUMNS) + 1;
  return (
    <div className={styles.hex} role="textbox" aria-label={label} aria-multiline="true" tabIndex={0} onKeyDown={handleKeyDown}>
      {Array.from({ length: rows }, (_, row) => {
        const start = row * COLUMNS;
        const line = bytes.slice(start, start + COLUMNS);
        return (
          <div key={row}>
            <span>{hex(start, 4)}</span>
            {Array.from({ length: COLUMNS }, (__, column) => (
              <span key={column} data-caret={start + column === caret || undefined} onMouseDown={() => move(start + column)}>
                {line[column] === undefined ? '' : hex(line[column], 2).toUpperCase()}
              </span>
            ))}
            <span>{line.map((byte) => (byte >= 32 && byte !== 127 && (byte < 127 || byte > 160) ? String.fromCharCode(byte) : '.')).join('')}</span>
          </div>
        );
      })}
    </div>
  );
};

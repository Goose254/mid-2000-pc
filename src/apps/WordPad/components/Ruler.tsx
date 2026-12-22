import React, { useRef, useState } from 'react';
import styles from './wordpad.module.scss';

import { Unit, UNITS } from '../options';
import { Indent } from '../richText';

const PIXELS_PER_POINT = 96 / 72;
const WIDTH = 1600;
/** Début du texte dans la règle. */
const ORIGIN = 16;

/** Une graduation chiffrée : sa longueur en unités, et ses divisions. */
const SCALES: Record<Unit, [step: number, divisions: number]> = { inches: [1, 8], centimeters: [1, 4], points: [36, 6], picas: [6, 6] };

interface RulerProps {
  unit: Unit;
  indent: Indent;
  tabs: number[];
  /** Largeur du texte en points, quand il s'arrête à la marge de droite. */
  width: number | null;
  onIndent: (indent: Indent) => void;
  onTabs: (tabs: number[]) => void;
}

type Handle = 'first' | 'hanging' | 'left' | 'right' | number;

/** Règle : un clic pose un taquet, qu'on retire en le tirant hors d'elle ; les curseurs règlent les retraits. */
export const Ruler: React.FC<RulerProps> = ({ unit, indent, tabs, width, onIndent, onTabs }) => {
  const root = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ handle: Handle; at: number; isOutside: boolean } | null>(null);
  const [step, divisions] = SCALES[unit];
  const space = step * UNITS[unit] * PIXELS_PER_POINT;

  /** Position de la souris, en points, calée sur les divisions. */
  const locate = (event: React.PointerEvent) => {
    const box = root.current!.getBoundingClientRect();
    const grid = (step * UNITS[unit]) / (divisions * 2);
    const at = Math.round((event.clientX - box.left - ORIGIN) / PIXELS_PER_POINT / grid) * grid;
    return { at: Math.max(0, Math.round(at * 100) / 100), isOutside: event.clientY < box.top - 8 || event.clientY > box.bottom + 8 };
  };
  const start = (handle: Handle) => (event: React.PointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    root.current!.setPointerCapture(event.pointerId);
    setDrag({ handle, ...locate(event) });
  };

  const applied = (): { indent: Indent; tabs: number[] } => {
    if (!drag) return { indent, tabs };
    const { handle, at, isOutside } = drag;
    if (typeof handle === 'number') {
      const others = tabs.filter((_, index) => index !== handle);
      return { indent, tabs: isOutside || at === 0 ? others : [...new Set([...others, at])].sort((a, b) => a - b) };
    }
    const { left, right, first } = indent;
    const next = {
      first: { left, right, first: at - left },
      // La première ligne ne bouge pas quand on ne tire que le bas.
      hanging: { left: at, right, first: left + first - at },
      left: { left: at, right, first },
      right: { left, right: Math.max(0, (width ?? at) - at), first },
    }[handle];
    return { indent: next, tabs };
  };
  const shown = applied();
  const px = (points: number) => Math.round(points * PIXELS_PER_POINT) + ORIGIN;

  return (
    <div
      ref={root}
      className={styles.ruler}
      aria-hidden="true"
      onPointerDown={start(tabs.length)}
      onPointerMove={(event) => drag && setDrag({ ...drag, ...locate(event) })}
      onPointerUp={() => {
        if (!drag) return;
        setDrag(null);
        if (typeof drag.handle === 'number') onTabs(shown.tabs);
        else onIndent(shown.indent);
      }}
    >
      <svg width={WIDTH} height="22" shapeRendering="crispEdges">
        <path d={`M0 0h${WIDTH}v2H0z`} fill="#000" />
        <path d={`M0 2h${WIDTH}v14H0z`} fill="#fff" />
        {width !== null && <path d={`M${px(width) - ORIGIN} 2h${WIDTH}v14H${px(width) - ORIGIN}z`} fill="#ece9d8" />}
        <path d={`M0 0h${WIDTH}v1H0z`} fill="#aca899" />
        <path d={`M0 17h${WIDTH}v1H0z`} fill="#fff" />
        {Array.from({ length: Math.floor((WIDTH / space) * divisions) }, (_, division) => {
          const index = division + 1;
          const x = Math.round((index / divisions) * space);
          if (index % divisions === 0) {
            return (
              <text key={index} x={x} y="13" textAnchor="middle">
                {(index / divisions) * step}
              </text>
            );
          }
          const isHalf = index % (divisions / 2) === 0;
          return <path key={index} d={isHalf ? `M${x} 7h1v5h-1zM${x} 17h1v2h-1z` : `M${x} 8h1v2h-1z`} fill={isHalf ? '#333' : '#000'} />;
        })}
      </svg>
      {shown.tabs.map((tab, index) => (
        <svg key={tab} className={styles.tab} style={{ left: px(tab) }} width="6" height="6" shapeRendering="crispEdges" onPointerDown={start(index)}>
          <path d="M0 0h2v4h4v2H0z" fill="#000" />
        </svg>
      ))}
      {width !== null && (
        <svg className={styles.indents} style={{ left: px(width - shown.indent.right) - 4 }} width="10" height="24" shapeRendering="crispEdges">
          <path d="M.500 16.500v-3l4-5 4 5v3z" fill="#ece9d8" stroke="#000" onPointerDown={start('right')} />
        </svg>
      )}
      <svg className={styles.indents} style={{ left: px(shown.indent.left) - 4 }} width="10" height="24" shapeRendering="crispEdges">
        <path d="M.500 16.500v-3l4-5 4 5v3z" fill="#ece9d8" stroke="#000" onPointerDown={start('hanging')} />
        <path d="M.500 16.500h8v6h-8z" fill="#ece9d8" stroke="#000" onPointerDown={start('left')} />
      </svg>
      <svg className={styles.indents} style={{ left: px(shown.indent.left + shown.indent.first) - 4, height: 9 }} width="10" height="9" shapeRendering="crispEdges">
        <path d="M.500 .500h8v3l-4 5-4-5z" fill="#ece9d8" stroke="#000" onPointerDown={start('first')} />
      </svg>
    </div>
  );
};

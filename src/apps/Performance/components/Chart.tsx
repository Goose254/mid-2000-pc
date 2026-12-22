import React, { useEffect, useRef } from 'react';
import styles from './performance.module.scss';

import { fontStyle } from '@/apps/Notepad/font';
import { LineStyle, MonitorSettings, scaleOf, Tracked } from '../monitor';
import { SAMPLE_COUNT, Samples } from '../samples';

/** Longueurs des traits et des blancs. */
const DASHES: Record<LineStyle, number[]> = { solid: [], dash: [9, 4], dot: [2, 3], dashDot: [9, 3, 2, 3], dashDotDot: [9, 3, 2, 3, 2, 3] };

interface ChartProps {
  settings: MonitorSettings;
  counters: Tracked[];
  samples: Samples;
  /** Valeur montrée par l'histogramme pour chaque compteur. */
  valueOf: (key: string) => number | null;
  selected: string | null;
  isHighlighted: boolean;
  label: string;
  onSelect: (key: string) => void;
  onOpen: () => void;
}

/** Une variable CSS et une couleur ordinaire se peignent pareil. */
const resolve = (canvas: HTMLCanvasElement, color: string): string => {
  const [, name, fallback] = /^var\((--[\w-]+), (.+)\)$/.exec(color) ?? [];
  return name ? getComputedStyle(canvas).getPropertyValue(name).trim() || fallback : color;
};

const isDark = (color: string): boolean => /^#[0-9a-f]{6}$/i.test(color) && [1, 3, 5].reduce((sum, at) => sum + parseInt(color.slice(at, at + 2), 16), 0) < 384;

/** Courbe qui balaie la fenêtre, ou histogramme de la valeur courante. */
export const Chart: React.FC<ChartProps> = ({ settings, counters, samples, valueOf, selected, isHighlighted, label, onSelect, onOpen }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** Cadre du tracé, pour retrouver la courbe sous le pointeur. */
  const plot = useRef({ left: 0, top: 0, width: 1, height: 1 });
  const { minimum, maximum, colors, display } = settings;

  const heightOf = (tracked: Tracked, value: number, height: number) =>
    Math.max(0, Math.min(1, (value * 10 ** scaleOf(tracked) - minimum) / (maximum - minimum))) * (height - 1);

  const draw = () => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const { width, height } = canvas;
    const font = settings.font ? fontStyle(settings.font) : null;
    context.font = font ? `${font.fontStyle} ${font.fontWeight} ${font.fontSize} ${font.fontFamily}` : `11px ${getComputedStyle(canvas).fontFamily}`;
    const background = resolve(canvas, colors.graph);
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
    context.fillStyle = colors.text;

    const top = settings.title ? 24 : 8;
    const numberWidth = settings.showsNumbers ? Math.ceil(context.measureText(String(maximum)).width) + 8 : 4;
    const left = numberWidth + (settings.axis ? 16 : 2);
    const area = { left, top, width: Math.max(1, width - left - 8), height: Math.max(1, height - top - 8) };
    plot.current = area;
    const bottom = top + area.height;

    context.textBaseline = 'middle';
    if (settings.title) {
      context.textAlign = 'center';
      context.fillText(settings.title, width / 2, 12);
    }
    if (settings.axis) {
      context.save();
      context.translate(9, top + area.height / 2);
      context.rotate(-Math.PI / 2);
      context.textAlign = 'center';
      context.fillText(settings.axis, 0, 0);
      context.restore();
    }

    // Dix graduations, ou moins quand elles se toucheraient.
    const divisions = [10, 5, 4, 2, 1].find((count) => area.height / count >= 14) ?? 1;
    context.lineWidth = 1;
    context.strokeStyle = colors.grid;
    context.beginPath();
    for (let index = 0; index <= divisions; index += 1) {
      const y = Math.round(bottom - (index / divisions) * (area.height - 1)) - 0.5;
      if (settings.showsNumbers) {
        context.textAlign = 'right';
        context.fillText(String(Math.round((minimum + ((maximum - minimum) * index) / divisions) * 100) / 100), left - 6, y);
      }
      if (settings.gridH || index === 0 || index === divisions) {
        context.moveTo(left, y);
        context.lineTo(left + area.width, y);
      }
    }
    const columns = settings.gridV && display === 'graph' ? 10 : 1;
    for (let index = 0; index <= columns; index += 1) {
      const x = Math.round(left + (index / columns) * (area.width - 1)) + 0.5;
      context.moveTo(x, top);
      context.lineTo(x, bottom);
    }
    context.stroke();

    context.save();
    context.beginPath();
    context.rect(left, top, area.width, area.height);
    context.clip();
    const highlight = isDark(background) ? '#ffffff' : '#000000';
    if (display === 'histogram') {
      const slot = area.width / Math.max(1, counters.length);
      counters.forEach((tracked, index) => {
        const value = valueOf(tracked.key);
        if (value === null) return;
        const bar = heightOf(tracked, value, area.height);
        context.fillStyle = isHighlighted && tracked.key === selected ? highlight : tracked.color;
        context.fillRect(Math.round(left + index * slot), Math.round(bottom - bar), Math.ceil(slot), Math.ceil(bar) + 1);
      });
    } else {
      const step = (area.width - 1) / (SAMPLE_COUNT - 1);
      // Le compteur choisi passe devant quand il est mis en évidence.
      const ordered = isHighlighted ? [...counters].sort((a, b) => Number(a.key === selected) - Number(b.key === selected)) : counters;
      for (const tracked of ordered) {
        const stands = isHighlighted && tracked.key === selected;
        context.strokeStyle = stands ? highlight : tracked.color;
        context.lineWidth = stands ? tracked.width + 2 : tracked.width;
        context.setLineDash(tracked.width === 1 ? DASHES[tracked.style] : []);
        context.beginPath();
        let isDrawing = false;
        (samples.values[tracked.key] ?? []).forEach((value, index) => {
          // Rien ne relie le dernier relevé au plus ancien, à droite de la barre.
          if (value === null) isDrawing = false;
          else {
            const y = bottom - 1 - heightOf(tracked, value, area.height);
            if (isDrawing && index !== samples.position + 1) context.lineTo(left + index * step, y);
            else context.moveTo(left + index * step, y);
            isDrawing = true;
          }
        });
        context.stroke();
      }
      context.setLineDash([]);
      if (samples.position >= 0) {
        context.fillStyle = colors.bar;
        context.fillRect(Math.round(left + samples.position * step), top, 2, area.height);
      }
    }
    context.restore();
  };
  const latest = useRef(draw);
  latest.current = draw;
  useEffect(() => latest.current());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
      latest.current();
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  /** Compteur sous le pointeur : la barre, ou la courbe la plus proche. */
  const counterAt = (event: React.MouseEvent): string | null => {
    const { left, top, width, height } = plot.current;
    const x = event.nativeEvent.offsetX - left;
    const y = event.nativeEvent.offsetY - top;
    if (x < 0 || x >= width) return null;
    if (display === 'histogram') return counters[Math.floor((x / width) * counters.length)]?.key ?? null;
    const index = Math.round((x / width) * (SAMPLE_COUNT - 1));
    const near = counters
      .map((tracked) => ({ key: tracked.key, value: samples.values[tracked.key]?.[index] ?? null, tracked }))
      .flatMap(({ key, value, tracked }) => (value === null ? [] : [{ key, gap: Math.abs(height - 1 - heightOf(tracked, value, height) - y) }]))
      .sort((a, b) => a.gap - b.gap)[0];
    return near && near.gap < 8 ? near.key : null;
  };

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={label}
      className={styles.chart}
      onDoubleClick={(event) => {
        const key = counterAt(event);
        if (key) onSelect(key);
        else onOpen();
      }}
    />
  );
};

/** Trait d'un compteur dans la légende. */
export const LineSample: React.FC<{ tracked: Tracked }> = ({ tracked: { color, width, style } }) => (
  <svg width="30" height="10" aria-hidden="true">
    <line x1="0" x2="30" y1="5" y2="5" stroke={color} strokeWidth={width} strokeDasharray={width === 1 ? DASHES[style].join(' ') : undefined} />
  </svg>
);

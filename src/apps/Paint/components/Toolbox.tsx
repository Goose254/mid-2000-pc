import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './paint.module.scss';

import type { Nib } from '../shapes';
import {
  BRUSHES,
  ERASER_SIZES,
  LINE_WIDTHS,
  SHAPE_MODES,
  SPRAY_SIZES,
  Tool,
  TOOLS,
  ToolSettings,
  ZOOMS,
} from '../tools';
import { ToolIcon } from './ToolIcon';

interface ToolboxProps {
  tool: Tool;
  onToolChange: (tool: Tool) => void;
  settings: ToolSettings;
  onSettingsChange: (changes: Partial<ToolSettings>) => void;
  isTransparent: boolean;
  onTransparentChange: (isTransparent: boolean) => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
}

const NibPreview: React.FC<{ nib: Nib }> = ({ nib: { shape, size } }) => (
  <svg viewBox="-5 -5 10 10" width="10" height="10" shapeRendering="crispEdges">
    {shape === 'round' && <circle r={size / 2} />}
    {shape === 'square' && <rect x={-size / 2} y={-size / 2} width={size} height={size} />}
    {shape === 'slash' && <path d={`M${-size / 2} ${size / 2}L${size / 2} ${-size / 2}`} stroke="#000" />}
    {shape === 'backslash' && <path d={`M${-size / 2} ${-size / 2}L${size / 2} ${size / 2}`} stroke="#000" />}
  </svg>
);

/** Boîte à outils, et les options de l'outil choisi. */
export const Toolbox: React.FC<ToolboxProps> = ({
  tool,
  onToolChange,
  settings,
  onSettingsChange,
  isTransparent,
  onTransparentChange,
  zoom,
  onZoomChange,
}) => {
  const { t } = useTranslation('Paint');

  const option = (key: React.Key, label: string, isActive: boolean, onClick: () => void, content: React.ReactNode) => (
    <button
      key={key}
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={isActive}
      className={isActive ? styles.activeOption : ''}
      onClick={onClick}
    >
      {content}
    </button>
  );

  const square = (size: number) => <span style={{ width: size, height: size, background: 'currentColor' }} />;
  const pixels = (size: number) => t('option.pixels', { count: size });

  const options = () => {
    switch (tool) {
      case 'freeSelect':
      case 'select':
      case 'text':
        return [false, true].map((value) =>
          option(
            String(value),
            t(value ? 'option.transparent' : 'option.opaque'),
            isTransparent === value,
            () => onTransparentChange(value),
            <span className={value ? styles.transparentSample : styles.opaqueSample} />
          )
        );
      case 'eraser':
        return ERASER_SIZES.map((size) =>
          option(size, pixels(size), settings.eraserSize === size, () => onSettingsChange({ eraserSize: size }), square(size))
        );
      case 'magnifier':
        return ZOOMS.map((value) => option(value, `${value}x`, zoom === value, () => onZoomChange(value), `${value}x`));
      case 'brush':
        return BRUSHES.map((nib) =>
          option(
            `${nib.shape}${nib.size}`,
            `${t(`option.${nib.shape}`)} ${pixels(nib.size)}`,
            settings.brush.shape === nib.shape && settings.brush.size === nib.size,
            () => onSettingsChange({ brush: nib }),
            <NibPreview nib={nib} />
          )
        );
      case 'airbrush':
        return SPRAY_SIZES.map((size) =>
          option(
            size,
            pixels(size),
            settings.spraySize === size,
            () => onSettingsChange({ spraySize: size }),
            <span className={styles.spraySample} style={{ width: size, height: size }} />
          )
        );
      case 'line':
      case 'curve':
        return LINE_WIDTHS.map((width) =>
          option(
            width,
            pixels(width),
            settings.lineWidth === width,
            () => onSettingsChange({ lineWidth: width }),
            <span style={{ width: 30, height: width, background: 'currentColor' }} />
          )
        );
      case 'rectangle':
      case 'polygon':
      case 'ellipse':
      case 'roundedRectangle':
        return SHAPE_MODES.map((mode) =>
          option(
            mode,
            t(`option.${mode}`),
            settings.shapeMode === mode,
            () => onSettingsChange({ shapeMode: mode }),
            <span className={`${styles.shapeSample} ${styles[mode]}`} />
          )
        );
      default:
        return null;
    }
  };

  return (
    <div className={styles.toolbox}>
      <div className={styles.tools} role="toolbar" aria-label={t('toolbox')}>
        {TOOLS.map((entry) => (
          <button
            key={entry}
            type="button"
            title={t(`tool.${entry}`)}
            aria-label={t(`tool.${entry}`)}
            aria-pressed={entry === tool}
            className={entry === tool ? styles.activeTool : ''}
            onClick={() => onToolChange(entry)}
          >
            <ToolIcon tool={entry} />
          </button>
        ))}
      </div>
      <div className={`${styles.options} ${tool === 'brush' ? styles.brushes : ''}`}>{options()}</div>
    </div>
  );
};

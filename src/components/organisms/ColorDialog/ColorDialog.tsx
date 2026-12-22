import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './ColorDialog.module.scss';

import { createSettingsStore } from '@/common/stores/settingsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { Hsl, hslToRgb, HUE_MAX, parseHex, RANGE, Rgb, rgbToHsl, toHex } from './hsl';

const BASIC_COLORS = [
  'ff8080', 'ffff80', '80ff80', '00ff80', '80ffff', '0080ff', 'ff80c0', 'ff80ff',
  'ff0000', 'ffff00', '80ff00', '00ff40', '00ffff', '0080c0', '8080c0', 'ff00ff',
  '804040', 'ff8040', '00ff00', '008080', '004080', '8080ff', '800040', 'ff0080',
  '800000', 'ff8000', '008000', '008040', '0000ff', '0000a0', '800080', '8000ff',
  '400000', '804000', '004000', '004040', '000080', '000040', '400040', '400080',
  '000000', '808000', '808040', '808080', '408080', 'c0c0c0', '400040', 'ffffff',
].map((color) => `#${color}`);

/** Couleurs personnalisées, communes à tous les programmes. */
const useCustomColorsStore = createSettingsStore<{ colors: string[] }>('mid-2000-pc-custom-colors-v1', { colors: Array(16).fill('#ffffff') });

interface ColorDialogProps {
  windowId?: string;
  color: string;
  onSelect: (color: string) => void;
  onClose: () => void;
}

const clamp = (value: number, max: number): number => Math.max(0, Math.min(max, Math.round(value) || 0));

/** Position de la souris dans un élément, de 0 à 1. */
const positionIn = (event: React.PointerEvent) => {
  const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
  return { x: (event.clientX - left) / width, y: (event.clientY - top) / height };
};

/** « Couleurs » : couleurs de base et personnalisées, puis nuancier complet. */
export const ColorDialog: React.FC<ColorDialogProps> = ({ windowId, color, onSelect, onClose }) => {
  const { t } = useTranslation('common', { keyPrefix: 'colorDialog' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { settings, change } = useCustomColorsStore();
  const [rgb, setRgb] = useState<Rgb>(() => parseHex(color));
  const [hsl, setHsl] = useState<Hsl>(() => rgbToHsl(parseHex(color)));
  /** Case choisie : sa position parmi les couleurs de base, puis personnalisées. */
  const [cell, setCell] = useState(() => BASIC_COLORS.indexOf(color.toLowerCase()));
  const [isExpanded, setIsExpanded] = useState(false);

  const hex = toHex(rgb);
  const pickRgb = (next: Rgb) => {
    setRgb(next);
    setHsl(rgbToHsl(next));
  };
  const pickHsl = (changes: Partial<Hsl>) => {
    const next = { ...hsl, ...changes };
    setHsl(next);
    setRgb(hslToRgb(next));
  };

  const cells = (colors: string[], first: number) =>
    colors.map((entry, index) => (
      <button
        key={index}
        type="button"
        aria-label={entry}
        aria-pressed={cell === first + index}
        style={{ '--color': entry } as React.CSSProperties}
        onClick={() => {
          setCell(first + index);
          pickRgb(parseHex(entry));
        }}
        onDoubleClick={() => onSelect(entry)}
      />
    ));

  const drag = (move: (position: { x: number; y: number }) => void) => ({
    onPointerDown: (event: React.PointerEvent) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      move(positionIn(event));
    },
    onPointerMove: (event: React.PointerEvent) => event.currentTarget.hasPointerCapture(event.pointerId) && move(positionIn(event)),
  });

  const field = (label: string, value: number, max: number, onChange: (value: number) => void) => (
    <label>
      {label}
      <Input value={String(value)} inputMode="numeric" onChange={({ target }) => onChange(clamp(Number(target.value), max))} />
    </label>
  );
  const channel = (label: string, index: number) =>
    field(label, rgb[index], 255, (value) => pickRgb(rgb.map((other, position) => (position === index ? value : other)) as Rgb));

  const addCustom = () => {
    const chosen = cell - BASIC_COLORS.length;
    const free = settings.colors.indexOf('#ffffff');
    const target = chosen >= 0 ? chosen : Math.max(0, free);
    change({ colors: settings.colors.map((entry, index) => (index === target ? hex : entry)) });
  };

  return (
    <Dialog hasHelp windowId={windowId} title={t('title')} onClose={onClose} onEnter={() => onSelect(hex)}>
      <div className={`${styles.colorDialog} ${isExpanded ? styles.expanded : ''}`}>
        <div className={styles.swatches}>
          <span>{t('basic')}</span>
          <div className={styles.cells}>{cells(BASIC_COLORS, 0)}</div>
          <span>{t('custom')}</span>
          <div className={styles.cells}>{cells(settings.colors, BASIC_COLORS.length)}</div>
          <Button className={styles.define} disabled={isExpanded} onClick={() => setIsExpanded(true)}>
            {t('define')}
          </Button>
          <div className={styles.buttons}>
            <Button data-autofocus="" onClick={() => onSelect(hex)}>
              {tDialog('ok')}
            </Button>
            <Button onClick={onClose}>{tDialog('cancel')}</Button>
          </div>
        </div>

        {isExpanded && (
          <div className={styles.mixer}>
            <div
              className={styles.spectrum}
              role="img"
              aria-label={t('spectrum')}
              {...drag(({ x, y }) => pickHsl({ hue: clamp(x * HUE_MAX, HUE_MAX), saturation: clamp((1 - y) * RANGE, RANGE) }))}
            >
              <i style={{ left: `${(hsl.hue / HUE_MAX) * 100}%`, top: `${(1 - hsl.saturation / RANGE) * 100}%` }} />
            </div>
            <div
              className={styles.luminosity}
              style={{ '--color': toHex(hslToRgb({ ...hsl, luminosity: RANGE / 2 })) } as React.CSSProperties}
              {...drag(({ y }) => pickHsl({ luminosity: clamp((1 - y) * RANGE, RANGE) }))}
            >
              <i style={{ top: `${(1 - hsl.luminosity / RANGE) * 100}%` }} />
            </div>
            <div className={styles.preview}>
              <span style={{ background: hex }} />
              {t('solid')}
            </div>
            <div className={styles.fields}>
              {field(t('hue'), hsl.hue, HUE_MAX, (hue) => pickHsl({ hue }))}
              {channel(t('red'), 0)}
              {field(t('saturation'), hsl.saturation, RANGE, (saturation) => pickHsl({ saturation }))}
              {channel(t('green'), 1)}
              {field(t('luminosity'), hsl.luminosity, RANGE, (luminosity) => pickHsl({ luminosity }))}
              {channel(t('blue'), 2)}
            </div>
            <Button className={styles.add} onClick={addCustom}>
              {t('add')}
            </Button>
          </div>
        )}
      </div>
    </Dialog>
  );
};

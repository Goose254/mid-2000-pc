import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { At, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import SkewXIcon from '@/assets/icons/paint-skew-x.png';
import SkewYIcon from '@/assets/icons/paint-skew-y.png';
import StretchXIcon from '@/assets/icons/paint-stretch-x.png';
import StretchYIcon from '@/assets/icons/paint-stretch-y.png';
import type { Transform } from '../bitmap';

const isBetween = (value: string, min: number, max: number): boolean =>
  /^-?\d+$/.test(value) && Number(value) >= min && Number(value) <= max;

const NumberInput: React.FC<{ label: string; value: string; onChange: (value: string) => void }> = ({ label, value, onChange }) => (
  <Input value={value} aria-label={label} onFocus={(event) => event.target.select()} onChange={(event) => onChange(event.target.value)} />
);

interface BaseProps {
  windowId: string;
  onClose: () => void;
}

/** Points par unité, à 96 points par pouce. */
const UNITS = { inches: 96, cm: 96 / 2.54, pixels: 1 };
type Unit = keyof typeof UNITS;
const MAX_SIZE = 1600;
const DEFAULT_SIZE = { width: 480, height: 320 };

interface AttributesDialogProps extends BaseProps {
  width: number;
  height: number;
  isMonochrome: boolean;
  /** Date et taille du fichier, s'il existe. */
  saved?: string;
  diskSize?: string;
  onSubmit: (width: number, height: number, isMonochrome: boolean) => void;
}

/** « Attributs » : taille et couleurs de la feuille. */
export const AttributesDialog: React.FC<AttributesDialogProps> = ({ width, height, isMonochrome, saved, diskSize, onSubmit, ...dialog }) => {
  const { t, i18n } = useTranslation('Paint', { keyPrefix: 'attributes' });
  const [unit, setUnit] = useState<Unit>('pixels');
  const [isMono, setIsMono] = useState(isMonochrome);
  const write = (pixels: number, to: Unit) => (to === 'pixels' ? String(pixels) : (pixels / UNITS[to]).toLocaleString(i18n.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const read = (value: string) => Math.round(Number(value.replace(',', '.')) * UNITS[unit]);
  const [size, setSize] = useState({ width: write(width, 'pixels'), height: write(height, 'pixels') });
  const [next, nextHeight] = [read(size.width), read(size.height)];

  return (
    <PageDialog
      {...dialog}
      title={t('title')}
      size={[351, 283]}
      ok={[264, 11]}
      cancel={[264, 39]}
      isValid={next >= 1 && next <= MAX_SIZE && nextHeight >= 1 && nextHeight <= MAX_SIZE}
      onSubmit={() => onSubmit(next, nextHeight, isMono)}
    >
      <At box={[20, 11, 236]}>{`${t('saved')} ${saved ?? t('never')}`}</At>
      <At box={[20, 28, 236]}>{`${t('disk')} ${diskSize ?? t('never')}`}</At>
      <At box={[20, 44, 236]}>{`${t('resolution')} ${t('dpi')}`}</At>
      <At box={[20, 72, 44]}>{t('width')}</At>
      <At box={[66, 68, 48, 20]}><NumberInput label={t('width')} value={size.width} onChange={(value) => setSize({ ...size, width: value })} /></At>
      <At box={[136, 72, 48]}>{t('height')}</At>
      <At box={[186, 68, 48, 20]}><NumberInput label={t('height')} value={size.height} onChange={(value) => setSize({ ...size, height: value })} /></At>
      <PageGroup box={[10, 94, 231, 46]} label={t('units')}>
        {(Object.keys(UNITS) as Unit[]).map((entry, index) => (
          <At key={entry} box={[[20, 94, 158][index], 114, 62, 16]}>
            <Radio
              name="unit"
              label={t(entry)}
              checked={unit === entry}
              onChange={() => {
                setSize({ width: write(next, entry), height: write(nextHeight, entry) });
                setUnit(entry);
              }}
            />
          </At>
        ))}
      </PageGroup>
      <PageGroup box={[10, 146, 231, 46]} label={t('colors')}>
        <At box={[20, 166, 110, 16]}><Radio name="colors" label={t('mono')} checked={isMono} onChange={() => setIsMono(true)} /></At>
        <At box={[158, 166, 76, 16]}><Radio name="colors" label={t('color')} checked={!isMono} onChange={() => setIsMono(false)} /></At>
      </PageGroup>
      {/* Comme sous Windows, seul un GIF déjà transparent s'y règle. */}
      <PageGroup box={[10, 198, 231, 78]} label={t('transparency')}>
        <At box={[20, 218, 218, 16]}><Checkbox label={t('transparent')} checked={false} disabled onChange={() => undefined} /></At>
        <At box={[50, 242, 118, 23]}><Button disabled>{t('choose')}</Button></At>
      </PageGroup>
      <At box={[264, 67, 75, 23]}>
        <Button onClick={() => setSize({ width: write(DEFAULT_SIZE.width, unit), height: write(DEFAULT_SIZE.height, unit) })}>{t('default')}</Button>
      </At>
    </PageDialog>
  );
};

const ROTATIONS: Transform[] = ['rotate90', 'rotate180', 'rotate270'];

/** « Retourner et faire pivoter ». */
export const FlipDialog: React.FC<BaseProps & { onSubmit: (transform: Transform) => void }> = ({ onSubmit, ...dialog }) => {
  const { t } = useTranslation('Paint', { keyPrefix: 'flip' });
  const [choice, setChoice] = useState<Transform>('flipHorizontal');
  const [angle, setAngle] = useState<Transform>('rotate90');
  const isRotation = ROTATIONS.includes(choice);
  return (
    <PageDialog {...dialog} title={t('title')} size={[300, 174]} ok={[213, 11]} cancel={[213, 39]} onSubmit={() => onSubmit(choice)}>
      <PageGroup box={[10, 11, 190, 153]} label={t('legend')}>
        {(['flipHorizontal', 'flipVertical'] as const).map((value, index) => (
          <At key={value} box={[20, 32 + index * 22, 175, 16]}>
            <Radio name="flip" label={t(value)} checked={choice === value} onChange={() => setChoice(value)} />
          </At>
        ))}
        <At box={[20, 75, 175, 16]}><Radio name="flip" label={t('rotate')} checked={isRotation} onChange={() => setChoice(angle)} /></At>
        {ROTATIONS.map((value, index) => (
          <At key={value} box={[74, 98 + index * 21, 60, 16]}>
            <Radio
              name="angle"
              label={t(value)}
              disabled={!isRotation}
              checked={angle === value}
              onChange={() => {
                setAngle(value);
                setChoice(value);
              }}
            />
          </At>
        ))}
      </PageGroup>
    </PageDialog>
  );
};

export interface StretchValues {
  stretchX: number;
  stretchY: number;
  skewX: number;
  skewY: number;
}

const STRETCH_FIELDS = [
  { key: 'stretchX', icon: StretchXIcon, label: 'horizontal', y: 32 },
  { key: 'stretchY', icon: StretchYIcon, label: 'vertical', y: 73 },
  { key: 'skewX', icon: SkewXIcon, label: 'skewX', y: 146 },
  { key: 'skewY', icon: SkewYIcon, label: 'skewY', y: 187 },
] as const;

/** « Étirer et incliner ». */
export const StretchDialog: React.FC<BaseProps & { onSubmit: (values: StretchValues) => void }> = ({ onSubmit, ...dialog }) => {
  const { t } = useTranslation('Paint', { keyPrefix: 'stretch' });
  const [values, setValues] = useState({ stretchX: '100', stretchY: '100', skewX: '0', skewY: '0' });
  const { stretchX, stretchY, skewX, skewY } = values;
  return (
    <PageDialog
      {...dialog}
      title={t('title')}
      size={[348, 244]}
      ok={[262, 11]}
      cancel={[262, 39]}
      isValid={[stretchX, stretchY].every((value) => isBetween(value, 1, 500)) && [skewX, skewY].every((value) => isBetween(value, -89, 89))}
      onSubmit={() => onSubmit({ stretchX: Number(stretchX), stretchY: Number(stretchY), skewX: Number(skewX), skewY: Number(skewY) })}
    >
      <PageGroup box={[10, 11, 240, 109]} label={t('stretch')}>{null}</PageGroup>
      <PageGroup box={[10, 125, 240, 109]} label={t('skew')}>{null}</PageGroup>
      {STRETCH_FIELDS.map(({ key, icon, label, y }) => (
        <React.Fragment key={key}>
          <At box={[22, y, 32, 32]}><img src={icon} alt="" /></At>
          <At box={[75, y + 12, 66]}>{t(label)}</At>
          <At box={[142, y + 10, 48, 20]}><NumberInput label={t(label)} value={values[key]} onChange={(value) => setValues({ ...values, [key]: value })} /></At>
          <At box={[195, y + 13, 40]}>{key.startsWith('stretch') ? '%' : t('degrees')}</At>
        </React.Fragment>
      ))}
    </PageDialog>
  );
};

/** Agrandissement et place de sa case. */
const CUSTOM_ZOOMS = [[1, 20, 62], [2, 20, 93], [4, 84, 62], [6, 84, 93], [8, 141, 62]] as const;

/** « Zoom personnalisé ». */
export const ZoomDialog: React.FC<BaseProps & { zoom: number; onSubmit: (zoom: number) => void }> = ({ zoom, onSubmit, ...dialog }) => {
  const { t } = useTranslation('Paint', { keyPrefix: 'zoom' });
  const [value, setValue] = useState(zoom);
  return (
    <PageDialog {...dialog} title={t('title')} size={[300, 135]} ok={[213, 11]} cancel={[213, 39]} onSubmit={() => onSubmit(value)}>
      <At box={[20, 11, 72]}>{t('current')}</At>
      <At box={[92, 11, 74]}>{`${zoom * 100}%`}</At>
      <PageGroup box={[10, 32, 190, 93]} label={t('legend')}>
        {CUSTOM_ZOOMS.map(([entry, x, y]) => (
          <At key={entry} box={[x, y, 56, 16]}>
            <Radio name="zoom" label={`${entry * 100}%`} checked={value === entry} onChange={() => setValue(entry)} />
          </At>
        ))}
      </PageGroup>
    </PageDialog>
  );
};

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './paint.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import type { Transform } from '../bitmap';

interface PaintDialogProps {
  windowId: string;
  title: string;
  isValid?: boolean;
  onSubmit: () => void;
  onClose: () => void;
  children: React.ReactNode;
}

const PaintDialog: React.FC<PaintDialogProps> = ({ windowId, title, isValid = true, onSubmit, onClose, children }) => {
  const { t } = useTranslation('common', { keyPrefix: 'dialog' });
  const submit = () => {
    if (!isValid) return;
    onSubmit();
    onClose();
  };
  return (
    <Dialog windowId={windowId} title={title} onClose={onClose} onEnter={submit}>
      <div className={styles.dialog}>
        <div className={styles.dialogFields}>{children}</div>
        <div className={styles.dialogButtons}>
          <Button disabled={!isValid} onClick={submit}>
            {t('ok')}
          </Button>
          <Button onClick={onClose}>{t('cancel')}</Button>
        </div>
      </div>
    </Dialog>
  );
};

const NumberField: React.FC<{ label: string; unit: string; value: string; onChange: (value: string) => void }> = ({
  label,
  unit,
  value,
  onChange,
}) => (
  <label className={styles.numberField}>
    <span>{label}</span>
    <Input
      value={value}
      onFocus={(event) => event.target.select()}
      onChange={(event) => onChange(event.target.value.replace(/[^\d-]/g, ''))}
    />
    <span>{unit}</span>
  </label>
);

const isBetween = (value: string, min: number, max: number): boolean =>
  /^-?\d+$/.test(value) && Number(value) >= min && Number(value) <= max;

interface BaseProps {
  windowId: string;
  onClose: () => void;
}

/** « Attributs » : taille de la feuille. */
export const AttributesDialog: React.FC<
  BaseProps & { width: number; height: number; onSubmit: (width: number, height: number) => void }
> = ({ width, height, onSubmit, ...dialog }) => {
  const { t } = useTranslation('Paint');
  const [size, setSize] = useState({ width: String(width), height: String(height) });
  return (
    <PaintDialog
      {...dialog}
      title={t('attributes.title')}
      isValid={isBetween(size.width, 1, 1600) && isBetween(size.height, 1, 1600)}
      onSubmit={() => onSubmit(Number(size.width), Number(size.height))}
    >
      <NumberField label={t('attributes.width')} unit={t('attributes.unit')} value={size.width} onChange={(value) => setSize({ ...size, width: value })} />
      <NumberField label={t('attributes.height')} unit={t('attributes.unit')} value={size.height} onChange={(value) => setSize({ ...size, height: value })} />
    </PaintDialog>
  );
};

const ROTATIONS: Transform[] = ['rotate90', 'rotate180', 'rotate270'];

/** « Retourner et faire pivoter ». */
export const FlipDialog: React.FC<BaseProps & { onSubmit: (transform: Transform) => void }> = ({ onSubmit, ...dialog }) => {
  const { t } = useTranslation('Paint');
  const [choice, setChoice] = useState<Transform>('flipHorizontal');
  const [angle, setAngle] = useState<Transform>('rotate90');
  const isRotation = ROTATIONS.includes(choice);
  return (
    <PaintDialog {...dialog} title={t('flip.title')} onSubmit={() => onSubmit(choice)}>
      <fieldset>
        <legend>{t('flip.legend')}</legend>
        {(['flipHorizontal', 'flipVertical'] as const).map((value) => (
          <Radio key={value} name="flip" label={t(`flip.${value}`)} checked={choice === value} onChange={() => setChoice(value)} />
        ))}
        <Radio name="flip" label={t('flip.rotate')} checked={isRotation} onChange={() => setChoice(angle)} />
        <div className={styles.angles}>
          {ROTATIONS.map((value) => (
            <Radio
              key={value}
              name="angle"
              label={t(`flip.${value}`)}
              disabled={!isRotation}
              checked={angle === value}
              onChange={() => {
                setAngle(value);
                setChoice(value);
              }}
            />
          ))}
        </div>
      </fieldset>
    </PaintDialog>
  );
};

export interface StretchValues {
  stretchX: number;
  stretchY: number;
  skewX: number;
  skewY: number;
}

/** « Étirer et incliner ». */
export const StretchDialog: React.FC<BaseProps & { onSubmit: (values: StretchValues) => void }> = ({ onSubmit, ...dialog }) => {
  const { t } = useTranslation('Paint');
  const [values, setValues] = useState({ stretchX: '100', stretchY: '100', skewX: '0', skewY: '0' });
  const field = (key: keyof StretchValues, label: string, unit: string) => (
    <NumberField label={label} unit={unit} value={values[key]} onChange={(value) => setValues({ ...values, [key]: value })} />
  );
  const { stretchX, stretchY, skewX, skewY } = values;
  return (
    <PaintDialog
      {...dialog}
      title={t('stretch.title')}
      isValid={[stretchX, stretchY].every((value) => isBetween(value, 1, 500)) && [skewX, skewY].every((value) => isBetween(value, -89, 89))}
      onSubmit={() =>
        onSubmit({ stretchX: Number(stretchX), stretchY: Number(stretchY), skewX: Number(skewX), skewY: Number(skewY) })
      }
    >
      <fieldset>
        <legend>{t('stretch.stretch')}</legend>
        {field('stretchX', t('stretch.horizontal'), '%')}
        {field('stretchY', t('stretch.vertical'), '%')}
      </fieldset>
      <fieldset>
        <legend>{t('stretch.skew')}</legend>
        {field('skewX', t('stretch.horizontal'), t('stretch.degrees'))}
        {field('skewY', t('stretch.vertical'), t('stretch.degrees'))}
      </fieldset>
    </PaintDialog>
  );
};

const CUSTOM_ZOOMS = [1, 2, 4, 6, 8];

/** « Zoom personnalisé ». */
export const ZoomDialog: React.FC<BaseProps & { zoom: number; onSubmit: (zoom: number) => void }> = ({ zoom, onSubmit, ...dialog }) => {
  const { t } = useTranslation('Paint');
  const [value, setValue] = useState(zoom);
  return (
    <PaintDialog {...dialog} title={t('zoom.title')} onSubmit={() => onSubmit(value)}>
      <p>{t('zoom.current', { value: zoom * 100 })}</p>
      <fieldset>
        <legend>{t('zoom.legend')}</legend>
        {CUSTOM_ZOOMS.map((entry) => (
          <Radio key={entry} name="zoom" label={`${entry * 100} %`} checked={value === entry} onChange={() => setValue(entry)} />
        ))}
      </fieldset>
    </PaintDialog>
  );
};

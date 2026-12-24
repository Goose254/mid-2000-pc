import React, { useEffect, useRef } from 'react';
import styles from './program.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { ProgressBar } from '@/components/atoms/ProgressBar/ProgressBar';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import { Textarea } from '@/components/atoms/Textarea/Textarea';
import { At, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import type { ProgramProcess } from '../runtime/ProgramProcess';
import type { ProgramControl } from '../runtime/view';
import { Surface } from './Surface';

interface ControlProps {
  process: ProgramProcess;
  control: ProgramControl;
  /** Étiquette placée juste avant un champ : c'est son nom. */
  name?: string;
}

const ROW_HEIGHT = 13;

const Face: React.FC<ControlProps> = ({ process, control, name }) => {
  const { id, kind, box, text, items, value, min, max, isEnabled } = control;
  const options = items.map((item, index) => (
    <option key={index} value={index}>
      {item}
    </option>
  ));

  switch (kind) {
    case 'label':
      return (
        <div className={styles.label} data-disabled={isEnabled ? undefined : ''}>
          {text}
        </div>
      );
    case 'button':
      return (
        <Button type="button" disabled={!isEnabled} onClick={() => process.send({ kind: 'click', id })}>
          {text}
        </Button>
      );
    case 'checkbox':
      return <Checkbox label={text} checked={value !== 0} disabled={!isEnabled} onChange={({ target }) => process.setValue(id, target.checked ? 1 : 0, 'click')} />;
    case 'radio':
      return <Radio label={text} checked={value !== 0} disabled={!isEnabled} onChange={() => process.setValue(id, 1, 'click')} />;
    case 'input':
      return <Input type="text" aria-label={name} value={text} disabled={!isEnabled} onChange={({ target }) => process.setText(id, target.value)} />;
    case 'textarea':
      return <Textarea aria-label={name} value={text} disabled={!isEnabled} onChange={({ target }) => process.setText(id, target.value)} />;
    case 'list':
      return (
        <div className={styles.list} onDoubleClick={() => value >= 0 && process.send({ kind: 'doubleClick', id })}>
          <Select
            size={Math.max(1, Math.floor((box[3] - 4) / ROW_HEIGHT))}
            style={{ width: '100%', height: '100%', boxSizing: 'border-box' }}
            aria-label={name}
            value={value}
            disabled={!isEnabled}
            onChange={({ target }) => process.setValue(id, Number(target.value))}
          >
            {options}
          </Select>
        </div>
      );
    case 'combo':
      return (
        <Select aria-label={name} value={value} disabled={!isEnabled} onChange={({ target }) => process.setValue(id, Number(target.value))}>
          {options}
        </Select>
      );
    case 'slider':
      return (
        <input
          type="range"
          aria-label={name}
          min={min}
          max={max}
          value={value}
          disabled={!isEnabled}
          onChange={({ target }) => process.setValue(id, Number(target.value))}
        />
      );
    case 'progress':
      return <ProgressBar label={name} value={max > min ? (value - min) / (max - min) : 0} />;
    case 'surface':
      return <Surface process={process} control={control} />;
    default:
      return null;
  }
};

/** Un contrôle demandé par un programme, rendu par les composants de Windows XP. */
export const Control: React.FC<ControlProps & { focus: { id: number } | null }> = ({ focus, ...props }) => {
  const { control } = props;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focus?.id !== control.id) return;
    ref.current?.querySelector<HTMLElement>('input, textarea, button, [tabindex="0"]')?.focus();
  }, [focus, control.id]);

  if (!control.isVisible) return null;
  if (control.kind === 'group') return <PageGroup box={control.box} label={control.text} />;
  return (
    <div ref={ref} style={{ display: 'contents' }}>
      <At box={control.box}>
        <Face {...props} />
      </At>
    </div>
  );
};
